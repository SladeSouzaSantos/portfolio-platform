import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../../src/app/api/portfolio-ai/chat/route.ts";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { prepareUpstreamRequest } from "../../src/server/http/upstreams.ts";

test("A rota retorna 404 em DEV e no TEST sem opt-in", async () => {
  const sandbox = { BFF_ENV: process.env.BFF_ENV, BFF_PUBLIC_CHAT_TEST_ENABLED: process.env.BFF_PUBLIC_CHAT_TEST_ENABLED };
  try {
    for (const [profile, enabled] of [["dev", "true"], ["test", "false"], ["prod", "true"]]) {
      process.env.BFF_ENV = profile;
      process.env.BFF_PUBLIC_CHAT_TEST_ENABLED = enabled;
      const response = await POST(new Request("https://127.0.0.1:19721/api/portfolio-ai/chat", { method: "POST" }));
      assert.equal(response.status, 404);
      assert.equal(response.headers.get("Cache-Control"), "private, no-store");
      assert.equal((await response.json()).code, "CONVERSATION_UNAVAILABLE");
    }
  } finally {
    for (const [key, value] of Object.entries(sandbox)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("O transporte público fixa destino HTTPS, método e identidade própria", () => {
  const config = {
    BFF_ENV: "test", KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:19724",
    MCP_SERVER_URL: "https://127.0.0.1:19725/mcp", PORTFOLIO_AI_BASE_URL: "https://127.0.0.1:19726",
  };
  const request = { operation: "assistant.public" as const, owner: "a".repeat(64), command: { kind: "start" } };
  const context = createRequestContext();
  const prepared = prepareUpstreamRequest(readServerConfig(config), request, context);
  assert.equal(prepared.url, "https://127.0.0.1:19726/api/v1/public-chat");
  assert.equal(prepared.init.method, "POST");
  assert.deepEqual(JSON.parse(prepared.init.body!), { kind: "start" });
  assert.equal((prepared.init.headers as Headers).get("X-Visitor-SHA256"), request.owner);
  assert.equal((prepared.init.headers as Headers).get("Cookie"), null);
  for (const destination of ["http://127.0.0.1:19726", "https://127.0.0.1:19999"]) {
    assert.throws(() => prepareUpstreamRequest(readServerConfig({ ...config, PORTFOLIO_AI_BASE_URL: destination }),
      request, context), /CONFIGURATION_INVALID/);
  }
});
