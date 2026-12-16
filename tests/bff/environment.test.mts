import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { ConfigurationError, readServerConfig } from "../../src/server/config/environment.ts";

test("DEV lê configuração lazy, tipada, congelada e mantém integração bloqueada", () => {
  const config = readServerConfig({ BFF_ENV: "dev" });
  assert.equal(config.environment, "dev"); assert.equal(config.integrationEnabled, false);
  assert.equal(config.upstreams.knowledge, "http://127.0.0.1:8084");
  assert.equal(config.upstreams.mcp, "http://127.0.0.1:8083/mcp");
  assert.equal(config.upstreams.assistant, "http://127.0.0.1:8081");
  assert.equal(config.deadlines.chat, 120000);
  for (const part of [config, config.upstreams, config.deadlines, config.limits]) assert.ok(Object.isFrozen(part));
});

test("TEST exige os três destinos explícitos; NODE_ENV não escolhe o perfil dos serviços", () => {
  assert.throws(() => readServerConfig({ BFF_ENV: "test" }), ConfigurationError);
  const config = readServerConfig({ BFF_ENV: "test", NODE_ENV: "production", KNOWLEDGE_SERVICE_BASE_URL: "http://127.0.0.1:9084", MCP_SERVER_URL: "http://localhost:9083/mcp", PORTFOLIO_AI_BASE_URL: "http://[::1]:9081" });
  assert.equal(config.environment, "test"); assert.equal(config.upstreams.knowledge, "http://127.0.0.1:9084");
});

for (const value of [undefined, "", "production", "prod", "DEV", "staging"]) {
  test(`Perfil ausente/não suportado é rejeitado (${String(value)})`, () => {
    assert.throws(() => readServerConfig({ BFF_ENV: value }), error => error instanceof ConfigurationError && error.fields.includes("BFF_ENV"));
  });
}

for (const value of ["true", "1", "False", "", " false "]) {
  test(`Ativação não pode ser ligada por variável (${JSON.stringify(value)})`, () => {
    assert.throws(() => readServerConfig({ BFF_ENV: "dev", BFF_INTEGRATION_ENABLED: value }), ConfigurationError);
  });
}

for (const destination of ["https://attacker.invalid", "http://127.0.0.1.attacker.invalid", "http://user:synthetic@127.0.0.1:8084", "http://127.0.0.1:8084?target=x", "http://127.0.0.1:8084#fragment", "file:///etc/passwd", "http://127.0.0.1:99999", "http://2130706433:8084", "http://127.0.0.1:8084/../", "http://127.0.0.1:8084/%2e", "http://127.0.0.1:8084\\@attacker.invalid", " http://127.0.0.1:8084", "http://127.0.0.1:8084\n"]) {
  test(`Destino ambíguo/fora da allowlist é recusado (${JSON.stringify(destination)})`, () => {
    assert.throws(() => readServerConfig({ BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: destination }), error => {
      assert.ok(error instanceof ConfigurationError); assert.ok(!error.message.includes(destination));
      assert.deepEqual(error.fields, ["KNOWLEDGE_SERVICE_BASE_URL"]); return true;
    });
  });
}

test("Bases não aceitam endpoints arbitrários ou MCP em path diferente", () => {
  for (const values of [{ KNOWLEDGE_SERVICE_BASE_URL: "http://localhost:8084/api/v1/admin" }, { PORTFOLIO_AI_BASE_URL: "http://localhost:8081/portfolio" }, { MCP_SERVER_URL: "http://localhost:8083" }, { MCP_SERVER_URL: "http://localhost:8083/mcp/" }]) assert.throws(() => readServerConfig({ BFF_ENV: "dev", ...values }), ConfigurationError);
});

test("Destinos exigem portas explícitas, distintas e separadas dos padrões DEV em TEST", () => {
  for (const value of ["http://localhost", "https://localhost:443", "http://localhost:8083"]) {
    assert.throws(() => readServerConfig({ BFF_ENV: "dev", KNOWLEDGE_SERVICE_BASE_URL: value }), ConfigurationError);
  }
  const example = parseEnv(readFileSync(new URL("../../.env.example", import.meta.url), "utf8"));
  assert.throws(() => readServerConfig({ ...example, BFF_ENV: "test" }), ConfigurationError);
});

test("Prefixos públicos são bloqueados também para chaves BFF novas ou com caixa mista", () => {
  for (const key of ["NEXT_PUBLIC_BFF_FUTURE", "Next_Public_Mcp_server_url", "bff_unknown"]) {
    assert.throws(() => readServerConfig({ BFF_ENV: "dev", [key]: "synthetic" }), ConfigurationError);
  }
});

test("Números devem ser inteiros positivos limitados, sem coerção permissiva", () => {
  for (const value of ["", "0", "-1", "1.5", "5e3", "NaN", " 10 ", "300001", "9007199254740993"]) assert.throws(() => readServerConfig({ BFF_ENV: "dev", BFF_CHAT_TIMEOUT_MS: value }), ConfigurationError);
  assert.equal(readServerConfig({ BFF_ENV: "dev", BFF_CHAT_TIMEOUT_MS: "42" }).deadlines.chat, 42);
  assert.throws(() => readServerConfig({ BFF_ENV: "dev", BFF_HTTP_MAX_REQUEST_BYTES: "65537" }), ConfigurationError);
  assert.throws(() => readServerConfig({ BFF_ENV: "dev", BFF_HTTP_MAX_RESPONSE_BYTES: "8388609" }), ConfigurationError);
});

test("Aliases públicos e variáveis BFF desconhecidas falham sem ecoar nomes arbitrários", () => {
  for (const values of [{ NEXT_PUBLIC_MCP_SERVER_URL: "http://localhost:8083/mcp" }, { NEXT_PUBLIC_BFF_ENV: "dev" }, { BFF_SYNTHETIC_SECRET: "do-not-expose" }]) assert.throws(() => readServerConfig({ BFF_ENV: "dev", ...values }), error => {
    assert.ok(error instanceof ConfigurationError); assert.deepEqual(error.fields, []); assert.ok(!JSON.stringify(error).includes("do-not-expose")); return true;
  });
});

test(".env.example é rastreável, só possui valores aceitos e não inclui segredos", () => {
  const body = readFileSync(new URL("../../.env.example", import.meta.url), "utf8");
  const env = parseEnv(body);
  assert.deepEqual(readServerConfig(env), readServerConfig({ BFF_ENV: "dev" }));
  assert.ok(Object.keys(env).every(key => !/secret|password|token|api.?key|NEXT_PUBLIC_/i.test(key)));
});
