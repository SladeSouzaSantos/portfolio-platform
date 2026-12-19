import assert from "node:assert/strict";
import { test } from "node:test";
import { publicCatalogMetrics } from "../../src/contracts/bff/public-catalog-summary.ts";
import { isPublicDashboardDevEnabled, readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { prepareUpstreamRequest } from "../../src/server/http/upstreams.ts";
import { getPublicCatalogSummary } from "../../src/server/knowledge/public-catalog-summary.ts";

const env = {
  NODE_ENV: "development", BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8084",
  BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED: "true",
};
const config = readServerConfig(env);
const context = createRequestContext();
const empty = Object.fromEntries(publicCatalogMetrics.map(key => [key, 0]));
const read = (response: unknown) => getPublicCatalogSummary(config, context, {
  transport: async () => ({ status: 200, contentType: "application/json", body: JSON.stringify(response) }),
});

test("Dashboard usa exclusivamente a operação fixa HTTPS, com opt-in local", () => {
  assert.equal(isPublicDashboardDevEnabled(env), true);
  assert.equal(isPublicDashboardDevEnabled({ ...env, NODE_ENV: "production" }), false);
  assert.equal(isPublicDashboardDevEnabled({ ...env, BFF_ENV: "test" }), false);
  assert.throws(() => readServerConfig({ ...env, KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:8084" }));
  const upstream = prepareUpstreamRequest(config, { operation: "knowledge.public.summary" }, context);
  assert.equal(upstream.url, "https://127.0.0.1:8084/api/v1/public/summary");
  assert.equal(upstream.init.method, "GET");
  assert.equal(upstream.init.cache, "no-store");
});

test("Dashboard aceita vazio real e rejeita métricas inconsistentes ou internas", async () => {
  assert.deepEqual(await read(empty), empty);
  for (const invalid of [
    { ...empty, privateProjects: 2 }, { ...empty, completedCourses: 1 },
    { ...empty, coursesWithCertificate: 1 }, { ...empty, tracks: 1 },
    { ...empty, competencyRelations: 2 }, { ...empty, projects: -1 },
    { ...empty, experiences: 0.5 }, { ...empty, sources: null },
  ]) await assert.rejects(read(invalid), { code: "UPSTREAM_RESPONSE_INVALID" });
  const valid = { ...empty, courses: 5, completedCourses: 3, coursesWithCertificate: 1, skills: 4, competencyRelations: 9 };
  assert.deepEqual(await read(valid), valid);
});

test("Dashboard propaga indisponibilidade e cancelamento sem fabricar totais", async () => {
  await assert.rejects(getPublicCatalogSummary(config, context, {
    transport: async () => { throw new BffFault("UPSTREAM_UNAVAILABLE"); },
  }), { code: "UPSTREAM_UNAVAILABLE" });
  await assert.rejects(getPublicCatalogSummary(config, context, {
    signal: AbortSignal.abort(),
    transport: async () => ({ status: 200, contentType: "application/json", body: JSON.stringify(empty) }),
  }), { code: "REQUEST_CANCELLED" });
});
