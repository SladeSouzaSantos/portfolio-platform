import assert from "node:assert/strict";
import test from "node:test";
import projects from "./fixtures/knowledge-projects.json" with { type: "json" };
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { prepareUpstreamRequest, type UpstreamRequest } from "../../src/server/http/upstreams.ts";
import { listKnowledgeProjects } from "../../src/server/knowledge/projects.ts";

const config = readServerConfig({ BFF_ENV: "dev" });
const context = createRequestContext();
const query = { page: 2, size: 2 };
const fault = (code: BffFault["code"]) => (error: unknown) => error instanceof BffFault && error.code === code;
const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
const withFetch = (fetch: HttpFetch, signal?: AbortSignal) => ({
  signal,
  transport: (settings: typeof config, request: UpstreamRequest, context: ReturnType<typeof createRequestContext>, signal?: AbortSignal) =>
    executeHttpRequest(settings, request, context, fetch, signal),
});

test("Lista usa GET fixo, traduz a segunda página e projeta apenas ID e nome", async () => {
  const result = await listKnowledgeProjects(config, query, context, withFetch(async (url, init) => {
    assert.equal(url, "http://127.0.0.1:8084/api/v1/catalog/projects?page=1&size=2");
    assert.equal(init.method, "GET");
    assert.equal(init.body, undefined);
    assert.equal(init.redirect, "manual");
    assert.equal(init.cache, "no-store");
    assert.equal(init.credentials, "omit");
    const headers = new Headers(init.headers);
    assert.deepEqual([...headers.keys()].sort(), ["accept", "x-correlation-id"]);
    assert.equal(headers.get("X-Correlation-ID"), context.correlationId);
    return json(projects);
  }));
  assert.deepEqual(result, {
    page: 2,
    size: 2,
    hasNext: true,
    items: [
      { id: "synthetic-project-03", name: "Projeto sintético 03" },
      { id: "synthetic-project-04", name: "Projeto sintético 04" },
    ],
  });
  assert.ok(Object.isFrozen(result) && Object.isFrozen(result.items) && Object.isFrozen(result.items[0]));
  assert.doesNotMatch(JSON.stringify(result), /sourcePath|repositoryUrl|private\.invalid|verificationStatus|total|visibility/);
});

test("Paginação aplica padrões, aceita página vazia e respeita o último índice admitido", async () => {
  const cases = [
    { input: {}, page: 0, size: 50, total: 0, items: [] },
    { input: { page: 3, size: 2 }, page: 2, size: 2, total: 2, items: [] },
    { input: { page: 10_001, size: 100 }, page: 10_000, size: 100, total: 1_000_101, items: projects.items },
  ];
  for (const { input, page, size, total, items } of cases) {
    const result = await listKnowledgeProjects(config, input, context, withFetch(async url => {
      assert.equal(new URL(url).search, `?page=${page}&size=${size}`);
      return json({ page, size, total, items });
    }));
    assert.deepEqual(result, { page: page + 1, size, hasNext: false, items: items.map(({ id, name }) => ({ id, name })) });
  }
});

test("Entrada inválida e parâmetros arbitrários não acionam o transporte", async () => {
  let calls = 0;
  const options = withFetch(async () => { calls++; return json(projects); });
  for (const input of [null, [], new Date(), { page: 0 }, { page: 10_002 }, { page: 1.5 }, { page: "1" },
    { size: 0 }, { size: 101 }, { size: NaN }, { size: undefined }, { ownerId: "synthetic" },
    { page: 1, size: 2, query: "page=9" }, { url: "https://private.invalid/synthetic" }]) {
    await assert.rejects(listKnowledgeProjects(config, input, context, options), fault("REQUEST_INVALID"));
  }
  assert.equal(calls, 0);
  for (const request of [
    { operation: "knowledge.projects" },
    { operation: "knowledge.projects", query: { page: 0, size: 100, ownerId: "synthetic" } },
    { operation: "knowledge.projects", query: { page: "0&ownerId=synthetic", size: 2 } },
    { operation: "knowledge.projects", query: { page: 10_001, size: 2 } },
    { operation: "knowledge.projects", query: { page: 0, size: 2 }, body: "{}" },
    { operation: "knowledge.summary", query: { page: 0, size: 2 } },
  ]) {
    assert.throws(() => prepareUpstreamRequest(config, request as UpstreamRequest, context), fault("REQUEST_INVALID"));
  }
});

test("DTO exige metadados coerentes e tipos dos campos do backend, inclusive os descartados", async () => {
  const [first, second] = projects.items;
  const invalidPages = [
    null, [], { ...projects, page: "1" }, { ...projects, page: 0 }, { ...projects, size: 3 },
    { ...projects, total: -1 }, { ...projects, total: Number.MAX_SAFE_INTEGER + 1 }, { ...projects, total: 3 },
    { ...projects, items: {} }, { ...projects, items: [first, second, first] },
    { ...projects, items: [first, first] }, { ...projects, items: [{ ...first, id: " " }] },
    { ...projects, items: [{ ...first, name: null }] }, { ...projects, items: [{ ...first, nature: 1 }] },
    { ...projects, items: [{ ...first, role: [] }] }, { ...projects, items: [{ ...first, visibility: {} }] },
    { ...projects, items: [{ ...first, verificationStatus: false }] },
    { ...projects, items: [{ ...first, technologies: [42] }] },
  ];
  for (const data of invalidPages) {
    await assert.rejects(listKnowledgeProjects(config, query, context, withFetch(async () => json(data))),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
  for (const response of [
    new Response('{"items":', { headers: { "Content-Type": "application/json" } }),
    new Response(JSON.stringify(projects), { headers: { "Content-Type": "text/html" } }),
    new Response(null, { status: 204 }),
  ]) {
    await assert.rejects(listKnowledgeProjects(config, query, context, withFetch(async () => response)),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
});

test("A página pública precisa de operação e validação próprias no BFF", async () => {
  const publicPage = {
    page: 1,
    size: 2,
    total: 3,
    items: [{ id: "synthetic-published-03", name: "Projeto publicado 03" }],
  };
  await assert.rejects(listKnowledgeProjects(config, query, context, withFetch(async () => json(publicPage))),
    fault("UPSTREAM_RESPONSE_INVALID"));
  assert.throws(() => prepareUpstreamRequest(config, {
    operation: "knowledge.public.projects",
  } as unknown as UpstreamRequest, context), fault("REQUEST_INVALID"));
});

test("Erros HTTP preservam status e correlação somente no servidor e descartam o corpo", async () => {
  const upstream = createRequestContext();
  for (const status of [400, 401, 403, 404, 429, 500]) {
    await assert.rejects(listKnowledgeProjects(config, query, context, withFetch(async () => new Response(
      "synthetic-private-error",
      { status, headers: { "X-Correlation-ID": upstream.correlationId, "WWW-Authenticate": "synthetic-private" } },
    ))), error => {
      assert.ok(error instanceof BffFault);
      assert.equal(error.code, "UPSTREAM_HTTP_ERROR");
      assert.equal(error.upstreamStatus, status);
      assert.equal(error.upstreamCorrelationId, upstream.correlationId);
      assert.deepEqual(toSafeBffError(error, context), {
        code: "UPSTREAM_HTTP_ERROR", correlationId: context.correlationId, outcome: "unknown",
      });
      return true;
    });
  }
});

test("Cancelamento anterior e durante a leitura não entrega resultado tardio", async () => {
  const before = new AbortController();
  before.abort();
  await assert.rejects(listKnowledgeProjects(config, query, context, withFetch(async () => assert.fail(), before.signal)),
    fault("REQUEST_CANCELLED"));

  const during = new AbortController();
  let upstreamSignal: AbortSignal | null | undefined;
  const pending = listKnowledgeProjects(config, query, context, withFetch(async (_url, init) => {
    upstreamSignal = init.signal;
    return new Promise<Response>(() => {});
  }, during.signal));
  during.abort();
  await assert.rejects(pending, fault("REQUEST_CANCELLED"));
  assert.equal(upstreamSignal?.aborted, true);
});

test("A lista usa o prazo de catálogo, sem novas tentativas", async () => {
  const short = readServerConfig({ BFF_ENV: "dev", BFF_CATALOG_TIMEOUT_MS: "20" });
  let calls = 0;
  await assert.rejects(listKnowledgeProjects(short, query, context, withFetch(async () => {
    calls++;
    return new Promise<Response>(() => {});
  })), fault("UPSTREAM_TIMEOUT"));
  assert.equal(calls, 1);
});

test("O adapter padrão continua bloqueado antes de qualquer fetch global", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => assert.fail("fetch global"));
  await assert.rejects(listKnowledgeProjects(config, query, context), fault("INTEGRATION_DISABLED"));
  assert.equal(fetch.mock.callCount(), 0);
});
