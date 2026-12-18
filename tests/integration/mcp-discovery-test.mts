import assert from "node:assert/strict";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import { discoverMcp } from "../../src/server/mcp/adapter.ts";

const target = process.argv[2];
assert.equal(process.argv.length, 3, "Informe somente a URL do MCP descartável de TEST");
assert.match(target, /^http:\/\/127\.0\.0\.1:\d{4,5}\/mcp$/);
const port = Number(new URL(target).port);
assert.ok(port > 1024 && ![3000, 8081, 8083, 8084, 8444, 5433, 5434].includes(port));

const config = readServerConfig({
  BFF_ENV: "test",
  KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:19080",
  MCP_SERVER_URL: target,
  PORTFOLIO_AI_BASE_URL: "http://127.0.0.1:19081",
});
const result = await discoverMcp(config, createRequestContext(), {
  transport(config, request, context, signal) {
    assert.ok(request.operation === "mcp.discover" || request.operation === "mcp.list");
    return executeHttpRequest(config, request, context, fetch, signal);
  },
});
console.log(JSON.stringify({ version: result.version, tools: result.tools.length }));
