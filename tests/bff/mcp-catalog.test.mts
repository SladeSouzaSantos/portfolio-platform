import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../../src/app/api/mcp/catalog/route.ts";
import { readServerConfig } from "../../src/server/config/environment.ts";
import type { requestUpstream } from "../../src/server/http/client.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { createMcpCatalogHandler } from "../../src/server/mcp/catalog-handler.ts";
import { mcpVersion } from "../../src/server/mcp/protocol.ts";

const url = "http://localhost:3000/api/mcp/catalog";
const config = readServerConfig({
  BFF_ENV: "test", MCP_SERVER_URL: "https://127.0.0.1:19083/mcp",
  KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:19084", PORTFOLIO_AI_BASE_URL: "http://127.0.0.1:19081",
  BFF_DISCOVERY_TIMEOUT_MS: "250",
});
const tool = {
  name: "calculateExperienceDuration", description: "Synthetic discovery",
  inputSchema: { type: "object", properties: { area: { type: "string" } }, required: ["area"] },
};
const discovery = { supportedVersions: [mcpVersion], capabilities: { tools: {} } };

function grant(fetch: HttpFetch, sessionKey = "synthetic-session", expiresAt = Date.now() + 60_000) {
  return {
    config, sessionKey, expiresAt, subject: "reader", issuer: "https://identity.test/realms/test",
    capabilities: ["mcp.discover"],
    transport: (...[cfg, request, context, signal]: Parameters<typeof requestUpstream>) =>
      executeHttpRequest(cfg, request, context, fetch, signal),
  };
}

test("Route Handler padrão fica fechado e não confia em headers ou cookies fornecidos", async () => {
  const response = await GET(new Request(url, {
    headers: { Cookie: "test-session=allowed", Authorization: "Bearer synthetic", "X-Capability": "mcp:discover" },
  }));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).code, "INTEGRATION_DISABLED");
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(response.headers.get("Set-Cookie"), null);
});

test("Sessões ausentes, inválidas, expiradas ou sem capacidade não alcançam o transporte", async () => {
  for (const [code, status] of [["SESSION_REQUIRED", 401], ["SESSION_EXPIRED", 401], ["ACCESS_DENIED", 403]] as const) {
    const response = await createMcpCatalogHandler(() => code)(new Request(url));
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, code);
  }
  const invalid = await createMcpCatalogHandler(() => grant(unexpectedFetch, ""))(new Request(url));
  const expired = await createMcpCatalogHandler(() => grant(unexpectedFetch, "test", Date.now() - 1))(new Request(url));
  assert.equal(invalid.status, 401);
  assert.equal(expired.status, 401);
});

const unexpectedFetch: HttpFetch = async () => assert.fail("transporte indevido");

test("A exceção de DNS do laboratório é exata e exclusiva de TEST", () => {
  const isolated = {
    BFF_ENV: "test",
    MCP_SERVER_URL: "https://mcp.test.portfolio.test:9444/mcp",
    KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:1",
    PORTFOLIO_AI_BASE_URL: "https://127.0.0.1:2",
  };
  assert.equal(readServerConfig(isolated).upstreams.mcp, isolated.MCP_SERVER_URL);
  for (const BFF_ENV of ["dev", "prod"]) {
    assert.throws(() => readServerConfig({ ...isolated, BFF_ENV }));
  }
  for (const MCP_SERVER_URL of [
    "http://mcp.test.portfolio.test:9444/mcp", "https://mcp.test.portfolio.test:9445/mcp",
    isolated.MCP_SERVER_URL + "?method=tools/list", isolated.MCP_SERVER_URL + "/messages",
  ]) assert.throws(() => readServerConfig({ ...isolated, MCP_SERVER_URL }));
});

test("Capacidade exata, TEST e destino HTTPS são obrigatórios mesmo com sessão ativa", async () => {
  const access = grant(unexpectedFetch);
  for (const capabilities of [[], ["mcp.listProjects.execute"], ["mcp.discover.extra"], ["tool-discoverer"]]) {
    const response = await createMcpCatalogHandler(() => ({ ...access, capabilities }))(new Request(url, {
      headers: { "X-Capability": "mcp.discover", "X-User": "reader" },
    }));
    assert.equal(response.status, 403);
  }
  for (const config of [
    readServerConfig({ BFF_ENV: "dev", MCP_SERVER_URL: "https://127.0.0.1:19083/mcp" }),
    readServerConfig({ BFF_ENV: "test", MCP_SERVER_URL: "http://127.0.0.1:19083/mcp",
      KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:19084", PORTFOLIO_AI_BASE_URL: "http://127.0.0.1:19081" }),
  ]) {
    const response = await createMcpCatalogHandler(() => ({ ...access, config }))(new Request(url));
    assert.equal(response.status, 404);
  }
});

test("Impede execução, parâmetros arbitrários e acesso cruzado antes de resolver sessão", async () => {
  const handler = createMcpCatalogHandler(() => assert.fail("não deveria resolver sessão"));
  for (const method of ["HEAD", "POST", "PUT", "DELETE"]) {
    const response = await handler(new Request(url, { method }));
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("Allow"), "GET");
  }
  assert.equal((await handler(new Request(url + "?method=tools%2Fcall"))).status, 400);
  assert.equal((await handler(new Request(url, { headers: { Origin: "https://example.test" } }))).status, 403);
});

test("GET autorizado usa somente as duas operações, correlaciona JSON/SSE e preserva o schema anunciado", async () => {
  const methods: string[] = [];
  let correlated = "";
  const access = grant(async (_, request) => {
    const { id, method } = JSON.parse(String(request.body));
    const headers = new Headers(request.headers);
    correlated ||= headers.get("X-Correlation-ID")!;
    assert.equal(headers.get("X-Correlation-ID"), correlated);
    assert.equal(headers.get("Authorization"), null);
    assert.equal(headers.get("Cookie"), null);
    assert.equal(headers.get("Mcp-Method"), method);
    methods.push(method);
    if (method === "server/discover") return Response.json({ jsonrpc: "2.0", id, result: discovery });
    const payload = JSON.stringify({ jsonrpc: "2.0", id, result: { tools: [tool], _meta: "private-canary" } });
    return new Response(`data: ${payload}\r\n\r\n`, { headers: { "Content-Type": "text/event-stream" } });
  });
  const response = await createMcpCatalogHandler(() => access)(new Request(url, { headers: { Cookie: "synthetic" } }));
  assert.equal(response.status, 200);
  assert.deepEqual(methods, ["server/discover", "tools/list"]);
  assert.equal(response.headers.get("X-Correlation-ID"), correlated);
  assert.deepEqual(await response.json(), { version: mcpVersion, tools: [tool], expiresAt: access.expiresAt });
});

test("Catálogo vazio é válido, enquanto deriva de contrato falha sem devolver o payload", async () => {
  for (const [tools, status] of [
    [[], 200], [[{ ...tool, name: "unknown" }], 502], [[tool, tool], 502],
    [[{ ...tool, annotations: { readOnlyHint: true } }], 502],
    [[{ ...tool, outputSchema: { type: "object" } }], 502],
    [[{ ...tool, inputSchema: { type: "object", properties: { area: { type: "number" } }, required: ["area"] } }], 502],
  ] as const) {
    const access = grant(async (_, request) => {
      const { id, method } = JSON.parse(String(request.body));
      return Response.json({ jsonrpc: "2.0", id, result: method === "server/discover" ? discovery : { tools } });
    });
    const response = await createMcpCatalogHandler(() => access)(new Request(url));
    assert.equal(response.status, status);
    const body = await response.json();
    if (status === 200) assert.deepEqual(body.tools, []);
    else assert.equal(body.code, "UPSTREAM_RESPONSE_INVALID");
  }
});

test("Revogação e troca de ator interrompem a próxima operação ou a entrega do catálogo", async () => {
  let calls = 0;
  const access = grant(async (_, request) => {
    calls++;
    const { id, method } = JSON.parse(String(request.body));
    return Response.json({ jsonrpc: "2.0", id, result: method === "server/discover" ? discovery : { tools: [tool] } });
  });
  for (const [denied, status] of [
    ["SESSION_REQUIRED", 401], [{ ...access, capabilities: [] }, 403],
    [{ ...access, sessionKey: "different-test-session" }, 401], [{ ...access, subject: "observer" }, 401],
    [{ ...access, issuer: "https://other.test" }, 401],
  ] as const) {
    for (const changeAt of [2, 3]) {
      calls = 0;
      let checks = 0;
      const response = await createMcpCatalogHandler(() => ++checks < changeAt ? access : denied)(new Request(url));
      assert.equal(response.status, status);
      assert.equal(calls, changeAt - 1);
      assert.ok(!Object.hasOwn(await response.json(), "tools"));
    }
  }
});

test("Timeout e indisponibilidade saem sem exceções privadas ou dados parciais", async () => {
  const deadline: HttpFetch = async (_, init) => new Promise((_, reject) => {
    init.signal?.addEventListener("abort", () => reject(new Error("private-canary")), { once: true });
  });
  for (const [fetch, status] of [[deadline, 504], [async () => { throw new Error("private-canary"); }, 503]] as const) {
    const response = await createMcpCatalogHandler(() => grant(fetch))(new Request(url));
    assert.equal(response.status, status);
    assert.doesNotMatch(await response.text(), /private-canary|"tools"/);
  }
});
