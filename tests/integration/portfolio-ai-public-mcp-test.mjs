import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";
import { resolve } from "node:path";

const origin = new URL(process.env.PUBLIC_PROJECT_TEST_MCP_ORIGIN);
assert.equal(origin.protocol, "https:");
assert.equal(origin.hostname, "127.0.0.1");
assert.ok(Number(origin.port) >= 1024);
assert.equal(origin.pathname, "/");
const tls = resolve(process.env.PUBLIC_PROJECT_TEST_TLS);
const ca = readFileSync(resolve(tls, "ca.crt"));

function probe(peer, path, method, params, extra = {}) {
  assert.ok(["/mcp", "/mcp-public", "/mcp-public/sse", "/mcp-public?extra=1"].includes(path));
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
  return new Promise((done, fail) => {
    const credentials = peer ? {
      cert: readFileSync(resolve(tls, peer + ".crt")), key: readFileSync(resolve(tls, peer + ".key")),
    } : {};
    const req = request(new URL(path, origin), {
      method: "POST", ca, ...credentials, agent: false, rejectUnauthorized: true, timeout: 3000,
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...extra },
    }, reply => {
      reply.resume();
      reply.on("end", () => done(reply.statusCode));
      reply.on("error", fail);
    });
    req.on("timeout", () => req.destroy(new Error("Probe timeout")));
    req.on("error", fail);
    req.end(body);
  });
}

const LIST = { name: "listPublicProjects", arguments: { page: 0 } };
const DETAIL = { name: "getPublicProjectDetails", arguments: { id: "studio-test-02" } };
await assert.rejects(probe(undefined, "/mcp-public", "tools/call", LIST), { code: /CERTIFICATE_REQUIRED|ECONNRESET|EPIPE/ });
const negatives = [
  ["observer", "/mcp-public", "tools/call", LIST, 403],
  ["internal", "/mcp-public", "tools/call", DETAIL, 403],
  ["public", "/mcp", "tools/list", {}, 403],
  ["public", "/mcp", "tools/call", { name: "getProjectDetails", arguments: { id: "studio-test-02" } }, 403],
  ["public", "/mcp-public", "tools/call", { name: "getProjectDetails", arguments: { id: "studio-test-02" } }, 403],
  ["public", "/mcp-public/sse", "tools/list", {}, 403],
  ["public", "/mcp-public?extra=1", "tools/list", {}, 403],
  ["public", "/mcp-public", "resources/list", {}, 403],
  ["public", "/mcp-public", "tools/call", { name: DETAIL.name, arguments: { id: 42 } }, 400],
  ["public", "/mcp-public", "tools/call", { name: DETAIL.name, arguments: { id: "bad/path" } }, 400],
  ["public", "/mcp-public", "tools/call", { name: LIST.name, arguments: { page: -1 } }, 400],
  ["public", "/mcp-public", "tools/call", { name: LIST.name, arguments: { page: 0, destination: "ignored" } }, 400],
];
for (const [peer, path, method, params, status] of negatives) {
  assert.equal(await probe(peer, path, method, params), status, `${peer} ${path} ${method}`);
}
assert.equal(await probe("public", "/mcp-public", "tools/call", LIST, { Origin: "https://example.invalid" }), 403);
console.log("PASS mTLS sem credencial e 13 negativas de identidade, método, destino, origem e argumentos.");
