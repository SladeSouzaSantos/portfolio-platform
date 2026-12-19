import assert from "node:assert/strict";
import { test } from "node:test";
import { isPublicDocumentsDevEnabled, readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { prepareUpstreamRequest } from "../../src/server/http/upstreams.ts";
import { getPublicDocument } from "../../src/server/knowledge/public-documents.ts";

const initial = { NODE_ENV: "development", BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8084" };
const env = { ...initial, BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED: "true" };
const config = readServerConfig(env);
const context = createRequestContext();
const item = { id: "document-a", title: "Documento sintético", classification: "documentation" };
const detail = { entry: item, summary: "Resumo sintético", relations: [{ type: "projects", id: "project-a", name: "Projeto" }] };
const invalid = { code: "UPSTREAM_RESPONSE_INVALID" };
const options = (payload: unknown) => ({
  transport: async () => ({ status: 200, contentType: "application/json", body: JSON.stringify(payload) }),
});

test("Documentos só é habilitado no DEV explícito, com destino fixo em HTTPS", () => {
  assert.equal(isPublicDocumentsDevEnabled(initial), false);
  assert.equal(isPublicDocumentsDevEnabled({ ...env, NODE_ENV: "production" }), false);
  assert.equal(isPublicDocumentsDevEnabled(env), true);
  assert.throws(() => readServerConfig({ ...env, KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:8084" }));
  const call = prepareUpstreamRequest(config, { operation: "knowledge.public.documents", selection: { id: item.id } }, context);
  assert.equal(call.url, "https://127.0.0.1:8084/api/v1/public/documents/document-a");
  assert.equal(call.init.method, "GET");
  assert.equal(call.init.cache, "no-store");
});

test("Documentos retorna só o resumo aprovado e relações públicas selecionadas", async () => {
  const read = (payload: unknown) => getPublicDocument(config, { id: item.id }, context, options(payload));
  assert.deepEqual(await read(detail), detail);
  for (const payload of [
    { ...detail, bytes: "not public" },
    { ...detail, entry: { ...item, sourceDocumentId: "private" } },
    { ...detail, entry: { ...item, classification: "snapshot" } },
    { ...detail, relations: [{ type: "snapshots", id: "private", name: "Privado" }] },
    { ...detail, relations: [...detail.relations, ...detail.relations] },
  ]) await assert.rejects(read(payload), invalid);
});

test("Documentos aceita catálogo vazio e rejeita uma página incoerente", async () => {
  const query = { query: { page: 1, size: 5, q: "", filter: "", order: "nameAsc" } };
  const page = { page: 0, size: 5, total: 0, catalogTotal: 0, classifications: [], items: [] };
  const read = (payload: unknown) => getPublicDocument(config, query, context, options(payload));
  assert.deepEqual(await read(page), { ...page, page: 1, hasNext: false });
  await assert.rejects(read({ ...page, catalogTotal: 3 }), invalid);
  await assert.rejects(read({ ...page, items: [item] }), invalid);
  await assert.rejects(getPublicDocument(config, { query: { ...query.query, filter: "snapshot" } }, context, options(page)),
    { code: "REQUEST_INVALID" });
});
