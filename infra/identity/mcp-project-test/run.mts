import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, randomUUID, X509Certificate } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { request } from "node:https";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import { setTimeout as pause } from "node:timers/promises";
import { readServerConfig } from "../../../src/server/config/environment.ts";
import { executeHttpRequest } from "../../../src/server/http/transport.ts";
import { createProjectDetailsTrial, projectDetailsTestCapability } from "../../../src/server/mcp/project-trial.ts";
import { mcpRequest, mcpVersion } from "../../../src/server/mcp/protocol.ts";

const lab = resolve("infra/identity/.local/i09-project-authz");
const tls = resolve(lab, "tls-" + randomUUID());
const app = resolve(lab, "mcp");
const loopback = "127.0.0.1";
const openssl = process.argv[2];
if (!openssl) throw Error("Pass the path to the existing OpenSSL binary.");
mkdirSync(tls);
const ssl = (...args: string[]) => execFileSync(openssl, args, { cwd: tls, stdio: "ignore", timeout: 10_000 });
const pass = randomBytes(24).toString("hex");
ssl("req", "-x509", "-newkey", "rsa:3072", "-noenc", "-sha256", "-days", "1", "-subj", "/CN=I09 Disposable CA",
    "-addext", "basicConstraints=critical,CA:TRUE,pathlen:0", "-addext", "keyUsage=critical,keyCertSign,cRLSign",
    "-keyout", "ca.key", "-out", "ca.crt");
const identities = ["reader", "other", "discoverer", "observer", "ai", "unmapped", "server"] as const;
type Peer = (typeof identities)[number];
for (const peer of identities) {
  const server = peer === "server";
  writeFileSync(resolve(tls, "extensions"), [
    "basicConstraints=critical,CA:FALSE", "keyUsage=critical,digitalSignature,keyEncipherment",
    "extendedKeyUsage=" + (server ? "serverAuth" : "clientAuth"),
    ...(server ? ["subjectAltName=IP:" + loopback] : []),
  ].join("\n"), { mode: 0o600 });
  ssl("req", "-new", "-newkey", "rsa:2048", "-noenc", "-subj", "/CN=" + peer,
      "-keyout", peer + ".key", "-out", peer + ".csr");
  ssl("x509", "-req", "-in", peer + ".csr", "-CA", "ca.crt", "-CAkey", "ca.key",
      "-set_serial", "0x" + randomBytes(16).toString("hex"), "-days", "1", "-sha256",
      "-extfile", "extensions", "-out", peer + ".crt");
}

execFileSync("keytool", ["-importcert", "-noprompt", "-alias", "trial-ca", "-file", "ca.crt", "-storetype", "PKCS12",
  "-keystore", "ca.p12", "-storepass", pass], { cwd: tls, stdio: "ignore", timeout: 10_000 });
const cert = (name: Peer) => readFileSync(resolve(tls, name + ".crt"));
const fingerprint = (name: Peer) => new X509Certificate(cert(name)).fingerprint256.replaceAll(":", "").toLowerCase();
const ca = readFileSync(resolve(tls, "ca.crt"));
const knowledgeReads: string[] = [];
const knowledge = createServer((req, res) => {
  knowledgeReads.push(req.url ?? "");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "GET" && req.url === "/api/v1/catalog/projects/test-project") {
    res.end(JSON.stringify({
      id: "test-project", name: "Projeto sintético do Java", nature: "PERSONAL", role: null,
      visibility: "PRIVATE", sourceType: "project", description: "Catálogo descartável", technologies: ["Java"],
      repositoryUrl: "https://hidden.invalid/repo", sourceUrl: "https://hidden.invalid/source", demoUrl: null,
    }));
  } else {
    res.writeHead(req.url === "/api/v1/catalog/projects/missing-approved" ? 404 : 500);
    res.end(JSON.stringify({ code: "RESOURCE_NOT_FOUND" }));
  }
});
await new Promise<void>((done, fail) => {
  knowledge.once("error", fail);
  knowledge.listen(0, loopback, done);
});
const knowledgeAddress = knowledge.address();
if (!knowledgeAddress || typeof knowledgeAddress === "string") throw Error("Fixture address");
const mcpPort = Number(process.argv[3] ?? "19444");
assert(Number.isInteger(mcpPort) && mcpPort > 1024 && mcpPort < 65536);
const target = "https://" + loopback + ":" + mcpPort + "/mcp";
const java = spawn("java", ["-jar", "target/quarkus-app/quarkus-run.jar"], {
  cwd: app, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  env: {
    NODE_ENV: "test", PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP,
    TRIAL_MCP_PORT: String(mcpPort), TRIAL_KNOWLEDGE_PORT: String(knowledgeAddress.port),
    TRIAL_TLS: tls.replaceAll("\\", "/"), TRIAL_STORE_PASSWORD: pass,
    TRIAL_READER: fingerprint("reader"), TRIAL_OTHER: fingerprint("other"), TRIAL_DISCOVERER: fingerprint("discoverer"),
    TRIAL_OBSERVER: fingerprint("observer"), TRIAL_AI: fingerprint("ai"),
  },
});
const exit = once(java, "close");
let javaLog = "";
for (const stream of [java.stdout, java.stderr]) stream.on("data", data => {
  if (javaLog.length < 20_000) javaLog += String(data);
});

function send(url: string, init: RequestInit, peer?: Peer): Promise<Response> {
  assert(url === target || url === target + "?probe=1" || url === target + "/messages" || url === target + "/sse");
  return new Promise((done, fail) => {
    const tlsIdentity = peer ? { cert: cert(peer), key: readFileSync(resolve(tls, peer + ".key")) } : {};
    const req = request(url, {
      method: init.method, headers: Object.fromEntries(new Headers(init.headers)), agent: false,
      ca, ...tlsIdentity, rejectUnauthorized: true, signal: init.signal ?? undefined, timeout: 3500,
    }, res => {
      const headers = new Headers();
      for (const [key, value] of Object.entries(res.headers)) if (value) headers.set(key, String(value));
      done(new Response(Readable.toWeb(res) as ReadableStream<Uint8Array>, { status: res.statusCode!, headers }));
    });
    req.on("timeout", () => req.destroy(Error("Transport timeout")));
    req.on("error", fail);
    req.end(init.body ? String(init.body) : undefined);
  });
}

function raw(peer: Peer | undefined, args: unknown, options: {
  tool?: string; method?: string; headerMethod?: string; url?: string; extra?: Record<string, string>;
} = {}) {
  const { tool = "getProjectDetails", method = "tools/call", headerMethod = method, url = target, extra = {} } = options;
  const headers = {
    "Content-Type": "application/json", Accept: "application/json, text/event-stream",
    "Mcp-Method": headerMethod, "Mcp-Protocol-Version": mcpVersion,
    ...(method === "tools/call" ? { "Mcp-Name": tool } : {}), ...extra,
  };
  const body = {
    ...JSON.parse(mcpRequest("tools/list", 1)), method,
  };
  if (method === "tools/call") Object.assign(body.params, { name: tool, arguments: args });
  return send(url, { method: "POST", headers, body: JSON.stringify(body) }, peer);
}
async function expectStatus(response: Promise<Response>, status: number) {
  const res = await response;
  assert.equal(res.status, status);
  const payload = await res.text();
  if (status >= 400) assert.equal(payload, "");
  return payload;
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 60 && java.exitCode === null; attempt++) {
    try { await expectStatus(raw("discoverer", {}, { method: "tools/list" }), 200); ready = true; break; }
    catch { await pause(250); }
  }
  assert(ready, "Disposable Quarkus did not come up with the expected TLS policy.");
  await assert.rejects(raw(undefined, { id: "test-project" }));
  await expectStatus(raw("unmapped", { id: "test-project" }), 403);
  await expectStatus(raw("other", { id: "test-project" }, { extra: { "X-User": "reader", "X-Role": projectDetailsTestCapability } }), 403);
  await expectStatus(raw("other", { id: "missing-unapproved" }), 403);
  await expectStatus(raw("observer", { id: "test-project" }), 403);
  await expectStatus(raw("discoverer", { id: "test-project" }), 403);
  await expectStatus(raw("ai", { id: "test-project" }), 403);
  await expectStatus(raw("ai", {}, { method: "server/discover" }), 403);
  await expectStatus(raw("ai", {}, { method: "tools/list" }), 200);
  await expectStatus(raw("reader", {}, { tool: "listProjects" }), 403);
  await expectStatus(raw("reader", { id: "test-project" }, { headerMethod: "tools/list" }), 403);
  await expectStatus(raw("reader", { id: "test-project" }, { url: target + "?probe=1" }), 403);
  await expectStatus(raw("reader", { id: "test-project" }, { url: target + "/messages" }), 403);
  await expectStatus(raw("reader", { id: "test-project" }, { url: target + "/sse" }), 403);
  for (const args of [{}, { id: 123 }, { id: " " }, { id: "a".repeat(201) }, { id: "test-project", actor: "reader" }]) {
    await expectStatus(raw("reader", args), 400);
  }
  assert.deepEqual(knowledgeReads, []);
  console.log("PASS Java negatives, discovery and AI list. Knowledge requests before authorization: 0.");

  const config = readServerConfig({
    BFF_ENV: "test", MCP_SERVER_URL: target,
    KNOWLEDGE_SERVICE_BASE_URL: "https://" + loopback + ":1", PORTFOLIO_AI_BASE_URL: "https://" + loopback + ":2",
  });
  const trace: { sent: string; echoed?: string }[] = [];
  const run = createProjectDetailsTrial(config, () => ({
    sessionKey: "test-session", subject: "test-reader", expiresAt: Date.now() + 60_000,
    capabilities: [projectDetailsTestCapability], projectIds: ["test-project", "missing-approved"],
  }), async (cfg, operation, context, signal) => {
    const response = await executeHttpRequest(cfg, operation, context, (url, init) => send(url, init, "reader"), signal);
    trace.push({ sent: context.correlationId, echoed: response.upstreamCorrelationId });
    return response;
  });
  const found = await run({ id: "TEST-PROJECT" });
  assert.equal(found.kind, "result", JSON.stringify(found));
  assert.equal(found.detail.found, true);
  assert.equal(found.detail.data?.id, "test-project");
  assert.equal(found.detail.data?.title, "Projeto sintético do Java");
  assert.equal(found.detail.data?.repositoryUrl, null);
  assert.equal(found.detail.data?.sourceUrl, null);
  assert.doesNotMatch(JSON.stringify(found), /hidden\.invalid/);
  assert.deepEqual(trace.splice(0), Array.from({ length: 3 }, () => ({ sent: found.correlationId, echoed: found.correlationId })));
  const missing = await run({ id: "missing-approved" });
  assert.equal(missing.kind, "result", JSON.stringify(missing));
  assert.deepEqual(missing.detail, { found: false, data: null });
  assert.deepEqual(trace, Array.from({ length: 3 }, () => ({ sent: missing.correlationId, echoed: missing.correlationId })));
  assert.deepEqual(knowledgeReads, ["/api/v1/catalog/projects/test-project", "/api/v1/catalog/projects/missing-approved"]);
  writeFileSync(resolve(lab, "synthetic-results.json"), JSON.stringify({ found, missing }, null, 2), { flag: "wx" });
  console.log("PASS real Java via BFF, results, not found and correlation across all three requests.");
} catch (error) {
  writeFileSync(resolve(lab, "java-diagnostic.log"), javaLog);
  throw error;
} finally {
  if (java.exitCode === null) java.kill();
  await exit;
  await new Promise<void>((done, fail) => knowledge.close(error => error ? fail(error) : done()));
}
