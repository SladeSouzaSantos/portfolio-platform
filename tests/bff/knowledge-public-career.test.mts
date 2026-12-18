import assert from "node:assert/strict";
import test from "node:test";
import { GET, HEAD } from "../../src/app/api/knowledge/public/career/[area]/route.ts";
import { isPublicCareerDevEnabled, readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { getPublicCareer } from "../../src/server/knowledge/public-career.ts";

const env = { NODE_ENV: "development", BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8084" };
const config = readServerConfig(env), context = createRequestContext();
const entry = {
  id: "edu-a", title: "Formação sintética", organization: "Instituição A", category: "Especialização",
  status: "in_progress", startPeriod: null, endPeriod: null, expectedWindow: "2027", currentAsOf: null,
  areas: [], tags: ["Competência associada"],
};
const list = { page: 0, size: 5, total: 1, catalogTotal: 3, filters: ["in_progress"], tagOptions: entry.tags, items: [entry] };
const using = (fetch: HttpFetch) => ({
  transport: (config: Parameters<typeof executeHttpRequest>[0], request: Parameters<typeof executeHttpRequest>[1],
    context: Parameters<typeof executeHttpRequest>[2], signal?: AbortSignal) => executeHttpRequest(config, request, context, fetch, signal),
});
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;

test("Formação usa operação fixa, filtros tipados, paginação e o status original", async () => {
  const result = await getPublicCareer(config, "education", { query: { page: 1, size: 5, q: " formação ", filter: "in_progress", tag: entry.tags[0], order: "idAsc" } },
    context, using(async (target, init) => {
      const url = new URL(target);
      assert.equal(url.origin + url.pathname, "https://127.0.0.1:8084/api/v1/public/education");
      assert.deepEqual(Object.fromEntries(url.searchParams), { page: "0", size: "5", q: "formação", filter: "in_progress", tag: entry.tags[0], order: "idAsc" });
      assert.equal(init.method, "GET");
      assert.equal(init.cache, "no-store");
      assert.equal(new Headers(init.headers).has("Authorization"), false);
      return Response.json(list);
    }));
  assert.deepEqual(result, { ...list, page: 1, hasNext: false });
});

test("O BFF rejeita metadados privados, totais incoerentes e conclusão fora do status", async () => {
  for (const changed of [
    { ...list, total: 2 }, { ...list, catalogTotal: 0 }, { ...list, filters: [] },
    { ...list, tagOptions: [] }, { ...list, items: [{ ...entry, issuer: "internal" }] },
    { ...list, items: [{ ...entry, endPeriod: "2024" }] }, { ...list, items: [{ ...entry, status: "finished" }] },
  ]) {
    await assert.rejects(getPublicCareer(config, "education", { query: { size: 5 } }, context, using(async () => Response.json(changed))),
      fault("UPSTREAM_RESPONSE_INVALID"));
  }
});

test("Detalhe profissional preserva relações permitidas e normaliza a retirada sem expor mensagem remota", async () => {
  const experience = { ...entry, id: "exp-a", status: null, category: null, expectedWindow: null, currentAsOf: "2025-02-19",
    startPeriod: "2024-03", areas: ["Engenharia"], tags: ["Java"] };
  const detail = { entry: experience, descriptions: ["Responsabilidade"], projects: [{ id: "project-a", name: "Projeto público" }] };
  const request = () => getPublicCareer(config, "experiences", { id: "exp-a" }, context, using(async (target) => {
    assert.equal(target, "https://127.0.0.1:8084/api/v1/public/experiences/exp-a");
    return Response.json(detail);
  }));
  assert.deepEqual(await request(), detail);
  for (const project of [{ ...detail.projects[0], path: "/internal" }, { id: "../admin", name: "Registro" }]) {
    await assert.rejects(getPublicCareer(config, "experiences", { id: "exp-a" }, context,
      using(async () => Response.json({ ...detail, projects: [project] }))), fault("UPSTREAM_RESPONSE_INVALID"));
  }
  await assert.rejects(getPublicCareer(config, "experiences", { id: "exp-a" }, context,
    using(async () => new Response("internal", { status: 404 }))), fault("PUBLIC_CAREER_RECORD_NOT_FOUND"));
});

test("O opt-in independente exige DEV e TLS, e a rota aceita somente áreas e parâmetros conhecidos", async () => {
  const key = "BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED";
  assert.equal(isPublicCareerDevEnabled(env), false);
  assert.equal(isPublicCareerDevEnabled({ ...env, [key]: "true" }), true);
  assert.equal(isPublicCareerDevEnabled({ ...env, [key]: "true", NODE_ENV: "production" }), false);
  assert.throws(() => readServerConfig({ ...env, [key]: "true", NODE_TLS_REJECT_UNAUTHORIZED: "0" }), fault("CONFIGURATION_INVALID"));
  assert.throws(() => readServerConfig({ ...env, [key]: "true", KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:8084" }), fault("CONFIGURATION_INVALID"));
  const backup = { ...process.env };
  const path = "http://localhost/api/knowledge/public/career/";
  const request = (area: string, query = "") => [new Request(path + area + query), { params: Promise.resolve({ area }) }] as const;
  try {
    Object.assign(process.env, env);
    delete process.env[key];
    assert.equal((await GET(...request("education"))).status, 404);
    process.env[key] = "true";
    for (const area of ["unknown", "admin", "projects"]) assert.equal((await GET(...request(area))).status, 404);
    for (const query of ["?page=1&page=2", "?destination=other", "?id=one&size=5", "?id=../admin", "?filter=finished"]) {
      const response = await GET(...request("education", query));
      assert.equal(response.status, 400);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
    }
    assert.equal((await HEAD(...request("experiences"))).status, 405);
  } finally {
    for (const name of [...Object.keys(env), key]) {
      if (backup[name] === undefined) delete process.env[name]; else process.env[name] = backup[name];
    }
  }
});
