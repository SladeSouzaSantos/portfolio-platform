import assert from "node:assert/strict";
import test from "node:test";
import { makeTrialFixture, syntheticGrant, syntheticProject } from "../fixtures/mcp-project-trial.ts";
import { readServerConfig } from "../../src/server/config/environment.ts";

test("Valida argumentos e bloqueia execução fora de TEST", async () => {
  const dev = makeTrialFixture({ environment: "dev" });
  const blocked = await dev.run({ id: "sample" });
  assert.equal(blocked.kind === "error" && blocked.code, "INTEGRATION_DISABLED");
  assert.equal(dev.requests.length, 0);
  assert.throws(() => readServerConfig({ BFF_ENV: "prod" }), { code: "CONFIGURATION_INVALID" });
  const fixture = makeTrialFixture();
  for (const args of [undefined, {}, { id: 1 }, { id: " " }, { id: "x".repeat(201) },
    { id: "sample", tool: "listProjects" }, { id: "sample", url: "https://example.invalid" }]) {
    const result = await fixture.run(args);
    assert.equal(result.kind === "error" && result.code, "REQUEST_INVALID");
  }
  assert.equal(fixture.requests.length, 0);
});

test("Exige sessão, capacidade específica e autorização do ID antes do transporte", async () => {
  const reader = syntheticGrant();
  for (const [grant, code] of [
    [undefined, "SESSION_REQUIRED"],
    [{ ...reader, expiresAt: 0 }, "SESSION_EXPIRED"],
    [{ ...reader, capabilities: ["mcp.discover"] }, "ACCESS_DENIED"],
    [{ ...reader, projectIds: ["another-project"] }, "ACCESS_DENIED"],
  ] as const) {
    const fixture = makeTrialFixture({ resolve: () => grant });
    const result = await fixture.run({ id: "SAMPLE" });
    assert.equal(result.kind === "error" && result.code, code);
    assert.equal(fixture.requests.length, 0);
  }
});

test("Usa ID canônico e correlação única para a operação e a apresentação", async () => {
  const fixture = makeTrialFixture();
  const result = await fixture.run({ id: "SAMPLE" });
  assert.equal(result.kind, "result");
  assert.deepEqual(result.detail, { found: true, data: syntheticProject });
  assert.doesNotMatch(JSON.stringify(result), /raw-upstream-fixture-message/);
  assert.deepEqual(fixture.requests.map(item => item.method), ["server/discover", "tools/list", "tools/call"]);
  assert.ok(fixture.requests.every(item => item.correlationId === result.correlationId));
  assert.match(result.correlationId, /^[a-f0-9-]{36}$/);
  assert.deepEqual((fixture.requests[2].params as { arguments: unknown }).arguments, { id: "sample" });
});

test("Distingue ausência, resposta inválida e timeout sem reenviar a chamada", async () => {
  const missing = await makeTrialFixture().run({ id: "missing" });
  assert.equal(missing.kind, "result");
  assert.deepEqual(missing.detail, { found: false, data: null });
  for (const [scenario, code] of [["invalid", "UPSTREAM_RESPONSE_INVALID"], ["timeout", "UPSTREAM_TIMEOUT"]] as const) {
    const fixture = makeTrialFixture({ scenario });
    const result = await fixture.run({ id: "sample" });
    assert.equal(result.kind, "error");
    assert.equal(result.code, code);
    assert.equal(result.outcome, "unknown");
    assert.equal(fixture.requests.filter(item => item.method === "tools/call").length, 1);
    assert.ok(fixture.requests.every(item => item.correlationId === result.correlationId));
  }
});

test("O cancelamento aborta a espera e propaga ao transporte", async () => {
  const controller = new AbortController();
  let aborted = false;
  const fixture = makeTrialFixture({ scenario: "pending", onCall: signal => {
    signal?.addEventListener("abort", () => { aborted = true; }, { once: true });
    controller.abort();
  } });
  const result = await fixture.run({ id: "sample" }, controller.signal);
  assert.equal(result.kind, "error");
  assert.equal(result.code, "REQUEST_CANCELLED");
  assert.equal(result.outcome, "unknown");
  assert.ok(aborted);
});

test("A retirada do acesso em voo impede entregar a resposta", async () => {
  let grant = syntheticGrant();
  const fixture = makeTrialFixture({ resolve: () => grant, onCall: () => {
    grant = { ...grant, projectIds: [] };
  } });
  const result = await fixture.run({ id: "sample" });
  assert.equal(result.kind === "error" && result.code, "ACCESS_DENIED");
  assert.doesNotMatch(JSON.stringify(result), /Projeto sintético/);
});
