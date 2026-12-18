import assert from "node:assert/strict";
import { readServerConfig, type ServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext, type RequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import type { UpstreamRequest } from "../../src/server/http/upstreams.ts";
import { listKnowledgeProjects } from "../../src/server/knowledge/projects.ts";

const [origin, mode, ...extra] = process.argv.slice(2);
if (extra.length || !/^https:\/\/127\.0\.0\.1:[1-9]\d{3,4}$/.test(origin ?? "") ||
    !["read", "timeout", "unavailable"].includes(mode) ||
    !process.env.NODE_EXTRA_CA_CERTS || process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0" ||
    process.env.NODE_USE_ENV_PROXY === "1") {
  throw new Error("A HTTPS loopback origin, a trusted local CA and an explicit probe mode are required");
}

const config = readServerConfig({
  BFF_ENV: "dev",
  BFF_INTEGRATION_ENABLED: "false",
  KNOWLEDGE_SERVICE_BASE_URL: origin,
  ...(mode === "timeout" ? { BFF_CATALOG_TIMEOUT_MS: "1" } : {}),
});
const context = createRequestContext();
const projectsPath = "/api/v1/catalog/projects";
let attempts = 0;

/** Transporte exclusivo do ensaio, desacoplado do cliente BFF usado pela aplicação. */
async function probeTransport(settings: ServerConfig, request: UpstreamRequest, ctx: RequestContext, signal?: AbortSignal) {
  if (settings !== config || request.operation !== "knowledge.projects") throw new BffFault("INTEGRATION_DISABLED");
  return executeHttpRequest(settings, request, ctx, (url, init) => {
    const destination = new URL(url);
    if (destination.origin !== origin || destination.pathname !== projectsPath || init.method !== "GET") {
      throw new BffFault("INTEGRATION_DISABLED");
    }
    attempts++;
    return fetch(destination, init);
  }, signal);
}

const isFault = (code: BffFault["code"]) => (error: unknown) => error instanceof BffFault && error.code === code;
const options = { transport: probeTransport };

if (mode === "read") {
  for (const request of [{ operation: "knowledge.summary" },
    { operation: "mcp.discover" }, { operation: "assistant.message", question: "Synthetic probe", sessionId: "11111111-1111-4111-8111-111111111111" }] as const) {
    await assert.rejects(probeTransport(config, request, context), isFault("INTEGRATION_DISABLED"));
  }
  await assert.rejects(listKnowledgeProjects(config, {}, context), isFault("INTEGRATION_DISABLED"));
  assert.equal(attempts, 0);

  for (const [page, expected] of [
    [1, [{ id: "i051-01", name: "Synthetic project 01" }, { id: "i051-02", name: "Synthetic project 02" }]],
    [2, [{ id: "i051-03", name: "Synthetic project 03" }]],
    [3, []],
  ] as const) {
    const result = await listKnowledgeProjects(config, { page, size: 2 }, context, options);
    assert.ok(result.page === page && result.size === 2 && result.hasNext === (page === 1), "Unexpected pagination");
    assert.ok(JSON.stringify(result.items) === JSON.stringify(expected), "Unexpected catalogue or projection");
  }
  assert.equal(attempts, 3);
  console.log(JSON.stringify({ mode, attempts, pageSizes: [2, 1, 0], projection: ["id", "name"], otherOperationsBlocked: true }));
} else {
  const code = mode === "timeout" ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNAVAILABLE";
  await assert.rejects(listKnowledgeProjects(config, { page: 1, size: 2 }, context, options), isFault(code));
  assert.equal(attempts, 1);
  console.log(JSON.stringify({ mode, attempts, code }));
}
