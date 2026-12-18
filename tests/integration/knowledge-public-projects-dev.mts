import assert from "node:assert/strict";
import { readServerConfig, type ServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext, type RequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import type { UpstreamRequest } from "../../src/server/http/upstreams.ts";
import { listPublicKnowledgeProjects } from "../../src/server/knowledge/public-projects.ts";

const [origin, mode, ...extra] = process.argv.slice(2);
if (extra.length || !/^https:\/\/127\.0\.0\.1:[1-9]\d{3,4}$/.test(origin ?? "") ||
    !["read", "revoked", "timeout", "unavailable", "untrusted"].includes(mode) ||
    (mode === "untrusted" ? !!process.env.NODE_EXTRA_CA_CERTS : !process.env.NODE_EXTRA_CA_CERTS) ||
    process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0" || process.env.NODE_USE_ENV_PROXY === "1") {
  throw new Error("This probe requires an explicit HTTPS loopback origin and the expected CA configuration");
}

const config = readServerConfig({
  BFF_ENV: "dev",
  BFF_INTEGRATION_ENABLED: "false",
  KNOWLEDGE_SERVICE_BASE_URL: origin,
  ...(mode === "timeout" ? { BFF_CATALOG_TIMEOUT_MS: "1" } : {}),
});
const context = createRequestContext();
const projectsPath = "/api/v1/public/projects";
let attempts = 0;
let tlsErrorCode: string | undefined;

async function probeTransport(settings: ServerConfig, request: UpstreamRequest, ctx: RequestContext, signal?: AbortSignal) {
  if (settings !== config || request.operation !== "knowledge.public.projects") throw new BffFault("INTEGRATION_DISABLED");
  return executeHttpRequest(settings, request, ctx, async (url, init) => {
    const destination = new URL(url);
    if (destination.origin !== origin || destination.pathname !== projectsPath || init.method !== "GET" || init.cache !== "no-store") {
      throw new BffFault("INTEGRATION_DISABLED");
    }
    attempts++;
    const response = await fetch(destination, init).catch((error: unknown) => {
      const cause = error instanceof Error ? error.cause : null;
      if (cause && typeof cause === "object" && "code" in cause && typeof cause.code === "string") tlsErrorCode = cause.code;
      throw error;
    });
    if (response.ok && response.headers.get("Cache-Control") !== "no-store") {
      await response.body?.cancel();
      throw new BffFault("UPSTREAM_RESPONSE_INVALID");
    }
    return response;
  }, signal);
}

const isFault = (code: BffFault["code"]) => (error: unknown) => error instanceof BffFault && error.code === code;
const options = { transport: probeTransport };
const project = (number: string) => ({ id: `public-probe-${number}`, name: `Synthetic project ${number}` });

if (mode === "read" || mode === "revoked") {
  for (const request of [
    { operation: "knowledge.projects", query: { page: 0, size: 2 } },
    { operation: "knowledge.summary" },
    { operation: "mcp.discover" },
    { operation: "assistant.message", question: "Synthetic probe", sessionId: "11111111-1111-4111-8111-111111111111" },
  ] as const) {
    await assert.rejects(probeTransport(config, request, context), isFault("INTEGRATION_DISABLED"));
  }
  await assert.rejects(listPublicKnowledgeProjects(config, {}, context), isFault("INTEGRATION_DISABLED"));
  assert.equal(attempts, 0);

  const rows = mode === "read" ? [[project("02"), project("04")], [project("05")], []] :
    [[project("04"), project("05")], [], []];
  const total = mode === "read" ? 3 : 2;
  for (const [index, items] of rows.entries()) {
    const page = index + 1;
    const result = await listPublicKnowledgeProjects(config, { page, size: 2 }, context, options);
    assert.deepEqual(result, { page, size: 2, total, hasNext: mode === "read" && page === 1, items });
  }
  assert.equal(attempts, 3);
  if (mode === "read") {
    const denied: number[] = [];
    for (const [method, path] of [
      ["HEAD", projectsPath], ["GET", "/api/v1/catalog/projects"], ["GET", "/api/v1/admin/projects"],
      ["GET", "/api/v1/knowledge/documents/snapshot"], ["GET", `${projectsPath}/public-probe-01`],
    ]) {
      const response = await fetch(origin + path, { method, redirect: "manual", cache: "no-store", credentials: "omit" });
      await response.body?.cancel();
      assert.ok(response.status === 401 || response.status === 403, `${method} ${path}: ${response.status}`);
      denied.push(response.status);
    }
    console.log(JSON.stringify({ deniedByJava: denied, otherBffOperationsBlocked: 4 }));
  }
  console.log(JSON.stringify({ mode, attempts, total, pageSizes: rows.map(items => items.length), noStore: true }));
} else {
  const code = mode === "timeout" ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNAVAILABLE";
  await assert.rejects(listPublicKnowledgeProjects(config, { page: 1, size: 2 }, context, options), isFault(code));
  assert.equal(attempts, 1);
  if (mode === "untrusted") assert.match(tlsErrorCode ?? "", /^(?:UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT_LOCALLY|SELF_SIGNED_CERT_IN_CHAIN)$/);
  console.log(JSON.stringify({ mode, attempts, code, ...(tlsErrorCode && { tlsErrorCode }) }));
}
