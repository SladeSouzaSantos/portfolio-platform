import assert from "node:assert/strict";
import test from "node:test";
import { readServerConfig, type ServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { prepareUpstreamRequest, type KnowledgePublicProjectsRequest } from "../../src/server/http/upstreams.ts";
import { listPublicKnowledgeProjects } from "../../src/server/knowledge/public-projects.ts";

const config = readServerConfig({ BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8444" });
const context = createRequestContext();
const fault = (code: BffFault["code"]) => (error: unknown) => error instanceof BffFault && error.code === code;
const withFetch = (fetch: HttpFetch, signal?: AbortSignal) => ({
  signal,
  transport: (settings: ServerConfig, request: KnowledgePublicProjectsRequest, ctx: typeof context, abort?: AbortSignal) =>
    executeHttpRequest(settings, request, ctx, fetch, abort),
});
const project = { id: "synthetic-published-03", name: "Projeto publicado 03" };
const lastPage = { page: 1, size: 2, total: 3, items: [project] };

test("O GET público usa HTTPS sem cache e expõe somente a projeção autorizada", async () => {
  const result = await listPublicKnowledgeProjects(config, { page: 2, size: 2 }, context, withFetch(async (url, init) => {
    assert.equal(url, "https://127.0.0.1:8444/api/v1/public/projects?page=1&size=2");
    assert.equal(init.method, "GET");
    assert.equal(init.body, undefined);
    assert.equal(init.cache, "no-store");
    assert.equal(init.credentials, "omit");
    assert.equal(init.redirect, "manual");
    const headers = new Headers(init.headers);
    assert.deepEqual([...headers.keys()].sort(), ["accept", "x-correlation-id"]);
    assert.equal(headers.get("X-Correlation-ID"), context.correlationId);
    return Response.json(lastPage);
  }));
  assert.deepEqual(result, { page: 2, size: 2, total: 3, hasNext: false, items: [project] });
  assert.ok(Object.isFrozen(result) && Object.isFrozen(result.items) && Object.isFrozen(result.items[0]));
});

test("O total público comporta início, catálogo vazio, página vazia e limite de navegação", async () => {
  const cases = [
    { input: {}, page: 0, size: 50, total: 0, items: [], hasNext: false },
    { input: { page: 1, size: 1 }, page: 0, size: 1, total: 2, items: [project], hasNext: true },
    { input: { page: 3, size: 2 }, page: 2, size: 2, total: 3, items: [], hasNext: false },
    { input: { page: 10_001, size: 1 }, page: 10_000, size: 1, total: 10_002, items: [project], hasNext: false },
  ];
  for (const { input, page, size, total, items, hasNext } of cases) {
    const result = await listPublicKnowledgeProjects(config, input, context, withFetch(async url => {
      assert.equal(new URL(url).search, `?page=${page}&size=${size}`);
      return Response.json({ page, size, total, items });
    }));
    assert.deepEqual(result, { page: page + 1, size, total, items, hasNext });
  }
});

test("Valores fora do contrato, campos extras e páginas parciais são rejeitados com erro seguro", async () => {
  for (const data of [null, [], { ...lastPage, page: 0 }, { ...lastPage, size: 3 },
    { ...lastPage, total: 2 }, { ...lastPage, total: -1 }, { ...lastPage, total: 3.5 }, { ...lastPage, total: 4 },
    { ...lastPage, total: Number.MAX_SAFE_INTEGER + 1 }, { ...lastPage, items: [] }, { ...lastPage, items: {} },
    { ...lastPage, total: 4, items: [project, project] }, { ...lastPage, items: [{ ...project, name: " " }] },
    { ...lastPage, items: [{ ...project, id: null }] }, { ...lastPage, items: [{ ...project, visibility: "private" }] },
    { ...lastPage, internalTotals: { count: 7 } }, { ...lastPage, items: [{ ...project, repositoryUrl: "https://private.invalid" }] },
  ]) {
    await assert.rejects(listPublicKnowledgeProjects(config, { page: 2, size: 2 }, context, withFetch(async () => Response.json(data))),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
  for (const response of [new Response(null, { status: 204 }), new Response("{", { headers: { "Content-Type": "application/json" } }),
    new Response("synthetic-private", { headers: { "Content-Type": "text/html" } })]) {
    await assert.rejects(listPublicKnowledgeProjects(config, { page: 2, size: 2 }, context, withFetch(async () => response)),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
});

test("Consumidor não escolhe destino, método, corpo, parâmetros arbitrários nem HTTP", async () => {
  const request = { operation: "knowledge.public.projects", query: { page: 0, size: 2 } } as const;
  for (const extra of [{ url: "https://example.invalid" }, { path: "/api/v1/admin/projects" }, { method: "POST" },
    { query: { page: 0, size: 2, visibility: "private" } }, { query: { page: "0&size=100", size: 2 } }, { body: "{}" }]) {
    assert.throws(() => prepareUpstreamRequest(config, { ...request, ...extra } as KnowledgePublicProjectsRequest, context), fault("REQUEST_INVALID"));
  }
  const plain = readServerConfig({ BFF_ENV: "dev" });
  assert.throws(() => prepareUpstreamRequest(plain, request, context), fault("CONFIGURATION_INVALID"));
  for (const input of [{ url: "https://example.invalid" }, { page: 0 }, { page: 10_002 }, { size: 101 }, { sort: "name" }]) {
    await assert.rejects(listPublicKnowledgeProjects(config, input, context, withFetch(async () => {
      assert.fail("Consulta inválida chegou ao fetch");
    })), fault("REQUEST_INVALID"));
  }
  await assert.rejects(listPublicKnowledgeProjects(config, {}, context), fault("INTEGRATION_DISABLED"));
});

test("Erros HTTP e indisponibilidade preservam os códigos e removem o corpo upstream", async () => {
  await assert.rejects(listPublicKnowledgeProjects(config, {}, context, withFetch(async () => new Response("synthetic-private", { status: 503 }))),
    (error: unknown) => fault("UPSTREAM_HTTP_ERROR")(error) && !JSON.stringify(toSafeBffError(error, context)).includes("synthetic-private"));
  await assert.rejects(listPublicKnowledgeProjects(config, {}, context, withFetch(async () => { throw new TypeError("synthetic-private"); })),
    fault("UPSTREAM_UNAVAILABLE"));
});

test("Deadline e cancelamento impedem que o adapter entregue resultado tardio", async () => {
  const short = readServerConfig({ BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8444", BFF_CATALOG_TIMEOUT_MS: "10" });
  const neverResponds: HttpFetch = () => new Promise(() => {});
  await assert.rejects(listPublicKnowledgeProjects(short, {}, context, withFetch(neverResponds)), fault("UPSTREAM_TIMEOUT"));
  const controller = new AbortController();
  const pending = listPublicKnowledgeProjects(config, {}, context, withFetch(neverResponds, controller.signal));
  controller.abort();
  await assert.rejects(pending, fault("REQUEST_CANCELLED"));
});
