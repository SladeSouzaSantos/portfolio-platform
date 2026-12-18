import assert from "node:assert/strict";
import test from "node:test";
import { GET, HEAD } from "../../src/app/api/knowledge/public/projects/v2/route.ts";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { getPublicProjectDetails, listPublicProjectDetails } from "../../src/server/knowledge/public-project-details.ts";

const config = readServerConfig({ BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8084" });
const context = createRequestContext();
const summary = { id: "project-a", name: "Projeto A", summary: "Descrição aprovada", nature: "study", applicationType: "API", technologies: ["Java"] };
const detail = { ...summary, technicalSummary: "Descrição técnica", repositoryUrl: null, demoUrl: "https://demo.example.org/a" };
const list = { page: 0, size: 5, total: 1, catalogTotal: 8, technologyOptions: ["Java"], items: [summary] };
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;
const using = (fetch: HttpFetch) => ({
  transport: (config: Parameters<typeof executeHttpRequest>[0], request: Parameters<typeof executeHttpRequest>[1],
    context: Parameters<typeof executeHttpRequest>[2], signal?: AbortSignal) => executeHttpRequest(config, request, context, fetch, signal),
});

test("A operação v2 usa destino fixo e preserva pesquisa, filtros, ordem e totais", async () => {
  const result = await listPublicProjectDetails(config, {
    page: 1, size: 5, q: " dados%_ ", nature: "study", technology: "Java", order: "nameDesc", quality: "incomplete",
  }, context, using(async (origin, init) => {
    const url = new URL(origin);
    assert.equal(url.origin, "https://127.0.0.1:8084");
    assert.equal(url.pathname, "/api/v2/public/projects");
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      page: "0", size: "5", q: "dados%_", nature: "study", technology: "Java", order: "nameDesc", quality: "incomplete",
    });
    assert.equal(init.method, "GET");
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "manual");
    return Response.json(list);
  }));
  assert.deepEqual(result, { ...list, page: 1, hasNext: false });
});

test("Campos extra, totais incoerentes e tecnologias fora das opções falham fechados", async () => {
  for (const response of [
    { ...list, total: 2 },
    { ...list, catalogTotal: 0 },
    { ...list, page: 1 },
    { ...list, technologyOptions: [] },
    { ...list, items: [{ ...summary, sourcePath: "private" }] },
    { ...list, items: [{ ...summary, nature: "unreviewed" }] },
  ]) await assert.rejects(listPublicProjectDetails(config, { size: 5 }, context, using(async () => Response.json(response))),
    fault("UPSTREAM_RESPONSE_INVALID"));
});

test("Detalhe é lido por ID e rejeita identificador, campos ou links fora da projeção", async () => {
  const actual = await getPublicProjectDetails(config, "project-a", context, using(async (url) => {
    assert.equal(url, "https://127.0.0.1:8084/api/v2/public/projects/project-a");
    return Response.json(detail);
  }));
  assert.deepEqual(actual, detail);
  await assert.rejects(getPublicProjectDetails(config, "../admin", context, using(async () => { throw new Error("unexpected fetch"); })),
    fault("REQUEST_INVALID"));
  for (const changed of [{ id: "private" }, { demoUrl: "https://127.0.0.1/private" }, { demoUrl: "https://user@demo.example.org" },
    { demoUrl: "javascript:alert(1)" }, { rawRepositoryUrl: "private" }]) {
    await assert.rejects(getPublicProjectDetails(config, "project-a", context, using(async () => Response.json({ ...detail, ...changed }))),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
  await assert.rejects(getPublicProjectDetails(config, "project-a", context, using(async () => new Response("private", { status: 404 }))),
    fault("PUBLIC_PROJECT_NOT_FOUND"));
});

test("v1 ligado não habilita v2 e o opt-in não funciona em PROD", async () => {
  const values = { ...process.env };
  try {
    process.env.BFF_ENV = "dev";
    Object.assign(process.env, { NODE_ENV: "development", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8084" });
    process.env.BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED = "true";
    delete process.env.BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED;
    const address = "http://localhost/api/knowledge/public/projects/v2";
    const unavailable = await GET(new Request(address));
    assert.equal(unavailable.status, 404);
    assert.equal(unavailable.headers.get("Cache-Control"), "no-store");
    assert.equal(HEAD().status, 404);
    process.env.BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED = "true";
    assert.equal(HEAD().status, 405);
    for (const query of ["?page=2&page=3", "?id=project-a&size=5", "?destination=other", "?q=%00"]) {
      assert.equal((await GET(new Request(address + query))).status, 400);
    }
    Object.assign(process.env, { NODE_ENV: "production" });
    assert.equal((await GET(new Request(address))).status, 404);
  } finally {
    for (const key of ["BFF_ENV", "NODE_ENV", "KNOWLEDGE_SERVICE_BASE_URL", "BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED", "BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED"]) {
      if (values[key] === undefined) delete process.env[key];
      else process.env[key] = values[key];
    }
  }
});
