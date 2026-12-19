import { deepEqual, rejects } from "node:assert/strict";
import { test } from "node:test";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { getPublicSource } from "../../src/server/knowledge/public-sources.ts";

const config = readServerConfig({ BFF_ENV: "dev", BFF_INTEGRATION_ENABLED: "false" });
const item = { id: "reviewed", title: "Referência", summary: null, classification: "reference", ownerType: "projects", originType: "documentation" };
const validDetail = { entry: item, url: "https://public.example.org/guide", relations: [{ type: "projects", id: "example", name: "Projeto" }] };
const invalidDetail = { name: "BffFault", code: "UPSTREAM_RESPONSE_INVALID" };

function detail(payload: unknown) {
  return getPublicSource(config, { id: item.id }, createRequestContext(), {
    transport: async () => ({ status: 200, contentType: "application/json", body: JSON.stringify(payload) }),
  });
}

test("Fontes mantém somente campos e relações do contrato público", async () => {
  deepEqual(await detail(validDetail), validDetail);
  for (const payload of [
    { ...validDetail, path: "private" },
    { ...validDetail, url: "https://public.example.org/guide?token=private" },
    { ...validDetail, entry: { ...item, classification: "documented" } },
    { ...validDetail, relations: [{ type: "experiences", id: "unrelated", name: "Outra área" }] },
    { ...validDetail, relations: [{ type: "competencies", id: "skill-unrelated", name: "Sem vínculo nativo" }] },
    { ...validDetail, relations: [...validDetail.relations, ...validDetail.relations] },
  ]) await rejects(detail(payload), invalidDetail);
});

test("Fontes rejeita paginação, filtros e facetas incoerentes", async () => {
  const query = { page: 1, size: 5, filter: "reference", tag: "projects" };
  const page = { page: 0, size: 5, total: 1, catalogTotal: 1, classifications: ["reference"], owners: ["projects"], items: [item] };
  const read = (payload: unknown) => getPublicSource(config, { query }, createRequestContext(), {
    transport: async () => ({ status: 200, contentType: "application/json", body: JSON.stringify(payload) }),
  });
  deepEqual(await read(page), { ...page, page: 1, hasNext: false });
  for (const payload of [
    { ...page, page: 1 }, { ...page, total: 4 }, { ...page, catalogTotal: 0 }, { ...page, classifications: ["declared"] },
  ]) await rejects(read(payload), invalidDetail);
});
