import assert from "node:assert/strict";
import test from "node:test";
import { GET, HEAD } from "../../src/app/api/knowledge/public/projects/route.ts";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { requestUpstream } from "../../src/server/http/client.ts";
import { createRequestContext } from "../../src/server/http/context.ts";

const path = "http://127.0.0.1:3000/api/knowledge/public/projects";
const enabled = {
  NODE_ENV: "development", BFF_ENV: "dev", BFF_INTEGRATION_ENABLED: "false",
  BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED: "true", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:8444",
};

function environment(values: Record<string, string>, callback: () => Promise<void>) {
  const original = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  Object.assign(process.env, values);
  return callback().finally(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("Opt-in só configura a lista pública em DEV com TLS verificado", () => {
  assert.equal(readServerConfig(enabled).publicProjectsDevEnabled, true);
  assert.equal(readServerConfig(enabled).integrationEnabled, false);
  assert.equal(readServerConfig({ ...enabled, NODE_ENV: "production" }).publicProjectsDevEnabled, false);
  assert.equal(readServerConfig({ ...enabled, BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED: "false" }).publicProjectsDevEnabled, false);
  assert.throws(() => readServerConfig({ ...enabled, BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED: "1" }));
  assert.throws(() => readServerConfig({ ...enabled, KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:8084" }));
  assert.throws(() => readServerConfig({ ...enabled, NODE_TLS_REJECT_UNAUTHORIZED: "0" }));
  assert.throws(() => readServerConfig({ ...enabled, NEXT_PUBLIC_BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED: "true" }));
});

test("PROD e DEV desabilitado respondem 404 sem conteúdo de negócio nem cache", async () => {
  for (const values of [{ ...enabled, NODE_ENV: "production" }, { ...enabled, BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED: "false" }]) {
    await environment(values, async () => {
      const response = await GET(new Request(path));
      assert.equal(response.status, 404);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal((await response.json()).code, "INTEGRATION_DISABLED");
      assert.equal(HEAD().status, 404);
    });
  }
});

test("DEV rejeita parâmetros duplicados, limites e tentativas de trocar o destino da operação", async () => {
  await environment(enabled, async () => {
    for (const search of ["page=1&page=1", "size=101", "page=00", "page=10002", "size=5.0", "page=-1", "q=synthetic", "origin=https://example.invalid", "method=POST"]) {
      const response = await GET(new Request(`${path}?${search}`));
      assert.equal(response.status, 400);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal((await response.json()).code, "REQUEST_INVALID");
    }
    assert.equal(HEAD().status, 405);
    for (const request of [
      { operation: "knowledge.projects", query: { page: 0, size: 5 } }, { operation: "knowledge.summary" },
      { operation: "mcp.discover" }, { operation: "mcp.call", tool: "listProjects", arguments: {} },
      { operation: "assistant.message", question: "synthetic", sessionId: "11111111-1111-4111-8111-111111111111" },
    ] as const) {
      await assert.rejects(requestUpstream(readServerConfig(enabled), request, createRequestContext()), { message: "INTEGRATION_DISABLED" });
    }
  });
});
