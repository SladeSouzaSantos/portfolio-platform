import test from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext, isCorrelationId } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { prepareUpstreamRequest, type UpstreamRequest } from "../../src/server/http/upstreams.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { requestUpstream } from "../../src/server/http/client.ts";

const config = (values: Record<string, string> = {}) => readServerConfig({ BFF_ENV: "dev", ...values });
const request: UpstreamRequest = { operation: "knowledge.summary" };
const sessionId = "11111111-1111-4111-8111-111111111111";
const response = (body = "{}") => new Response(body, { headers: { "Content-Type": "application/json" } });
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;

test("Destinos/métodos/headers são fechados; não há forwarding de cookies ou identidade", () => {
  const context = createRequestContext();
  const get = prepareUpstreamRequest(config(), request, context);
  assert.equal(get.url, "http://127.0.0.1:8084/api/v1/catalog/summary");
  assert.equal(get.init.method, "GET"); assert.equal(get.init.redirect, "manual"); assert.equal(get.init.cache, "no-store"); assert.equal(get.init.credentials, "omit");
  assert.deepEqual([...get.init.headers.keys()].sort(), ["accept", "x-correlation-id"]);
  assert.equal(get.init.headers.get("X-Correlation-ID"), context.correlationId);
  const mcp = prepareUpstreamRequest(config(), { operation: "mcp.discover" }, context);
  assert.equal(mcp.url, "http://127.0.0.1:8083/mcp"); assert.equal(mcp.init.method, "POST");
  assert.equal(mcp.init.headers.get("Accept"), "application/json, text/event-stream");
  const ai = prepareUpstreamRequest(config(), { operation: "assistant.message", sessionId, question: "Pergunta fictícia" }, context);
  assert.equal(ai.url, "http://127.0.0.1:8081/portfolio"); assert.equal(ai.init.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.equal(ai.init.headers.get("Session-Id"), sessionId);
});

test("Operação arbitrária, opções de proxy e contexto injetado são rejeitados antes do transporte", async () => {
  let calls = 0; const fetch: HttpFetch = async () => { calls++; return response(); };
  for (const bad of [{ operation: "__proto__" }, { operation: "constructor" }, { operation: "knowledge.admin" }, { operation: "https://attacker.invalid" }, { ...request, url: "https://attacker.invalid" }, { ...request, headers: { Authorization: "synthetic" } }, { ...request, method: "DELETE" }, { ...request, body: "{}" }]) await assert.rejects(executeHttpRequest(config(), bad as UpstreamRequest, createRequestContext(), fetch), fault("REQUEST_INVALID"));
  await assert.rejects(executeHttpRequest(config(), request, { correlationId: "injected\r\nAuthorization: synthetic" }, fetch), fault("REQUEST_INVALID"));
  assert.equal(calls, 0);
});

test("Limite de corpo conta bytes UTF-8 e não unidades de texto", async () => {
  let calls = 0; const fetch: HttpFetch = async () => { calls++; return response(); };
  await assert.rejects(executeHttpRequest(config({ BFF_HTTP_MAX_REQUEST_BYTES: "3" }), { operation: "assistant.message", sessionId, question: "😀" }, createRequestContext(), fetch), fault("REQUEST_INVALID"));
  await assert.rejects(executeHttpRequest(config(), { operation: "assistant.message" } as UpstreamRequest, createRequestContext(), fetch), fault("REQUEST_INVALID")); assert.equal(calls, 0);
});

test("Uma cópia com destino substituído não contorna a validação da configuração", async () => {
  const original = config();
  const forged = { ...original, upstreams: { ...original.upstreams, knowledge: "https://remote.invalid" } };
  let calls = 0;
  const fetch: HttpFetch = async () => { calls++; return response(); };
  await assert.rejects(executeHttpRequest(forged, request, createRequestContext(), fetch), fault("CONFIGURATION_INVALID"));
  assert.equal(calls, 0);
});

test("Contexto gera UUID independente e não reutiliza a correlação gerada pelo Knowledge", async () => {
  const context = createRequestContext(), upstream = createRequestContext(); assert.ok(isCorrelationId(context.correlationId)); assert.notEqual(context.correlationId, upstream.correlationId);
  const result = await executeHttpRequest(config(), request, context, async () => new Response("{}", { headers: { "Content-Type": "application/json", "X-Correlation-ID": upstream.correlationId, "Set-Cookie": "synthetic-private" } }));
  assert.equal(result.upstreamCorrelationId, upstream.correlationId); assert.ok(!("headers" in result)); assert.ok(!JSON.stringify(result).includes("synthetic-private"));
  const invalid = await executeHttpRequest(config(), request, context, async () => new Response("{}", { headers: { "Content-Type": "application/json", "X-Correlation-ID": "untrusted-synthetic" } })); assert.equal(invalid.upstreamCorrelationId, undefined);
});

test("Respostas JSON/texto/SSE são limitadas, preservando texto integral e vazio sem interpretação de domínio", async () => {
  const controller = new AbortController();
  const json = await executeHttpRequest(config(), request, createRequestContext(), async () => response('{"zero":0,"unknown":null}'), controller.signal);
  assert.equal(json.body, '{"zero":0,"unknown":null}'); assert.ok(Object.isFrozen(json));
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  const text = "Resposta fictícia íntegra\n\n- Um\n- Dois 😀";
  const ai = await executeHttpRequest(config(), { operation: "assistant.message", sessionId, question: "exemplo" }, createRequestContext(), async () => new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } })); assert.equal(ai.body, text);
  const message = '{"jsonrpc":"2.0","id":1,"result":{}}';
  const upstreamId = createRequestContext().correlationId;
  const mcp = await executeHttpRequest(config(), { operation: "mcp.discover" }, createRequestContext(), async () =>
    new Response("data: " + message + "\n\n", { headers: { "Content-Type": "text/event-stream", "X-Correlation-ID": upstreamId } }));
  assert.equal(mcp.body, message);
  assert.equal(mcp.upstreamCorrelationId, upstreamId);
  const empty = await executeHttpRequest(config(), request, createRequestContext(), async () => new Response(null, { status: 204 })); assert.equal(empty.body, ""); assert.equal(empty.contentType, null);
});

test("Redirecionamento não é seguido nem expõe Location", async () => {
  let calls = 0;
  await assert.rejects(executeHttpRequest(config(), request, createRequestContext(), async (_url, init) => { calls++; assert.equal(init.redirect, "manual"); return new Response(null, { status: 302, headers: { Location: "https://attacker.invalid/private" } }); }), fault("UPSTREAM_REDIRECT_BLOCKED")); assert.equal(calls, 1);
});

test("Falha HTTP mantém UUID upstream válido apenas no servidor", async () => {
  const context = createRequestContext();
  for (const id of [createRequestContext().correlationId, "synthetic-private"]) {
    const fetch: HttpFetch = async () => new Response("synthetic-private", {
      status: 401,
      headers: { "X-Correlation-ID": id, "WWW-Authenticate": "Basic" },
    });
    await assert.rejects(executeHttpRequest(config(), request, context, fetch), error => {
      assert.ok(error instanceof BffFault);
      assert.equal(error.upstreamCorrelationId, isCorrelationId(id) ? id : undefined);
      assert.deepEqual(toSafeBffError(error, context), {
        code: "UPSTREAM_HTTP_ERROR", correlationId: context.correlationId, outcome: "unknown",
      });
      return true;
    });
  }
});

test("Resposta UTF-8 fragmentada no limite exato não ganha bytes extras", async () => {
  const body = '"ação😀"';
  const bytes = new TextEncoder().encode(body);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
  const limits = config({ BFF_HTTP_MAX_RESPONSE_BYTES: String(bytes.length) });
  const result = await executeHttpRequest(limits, request, createRequestContext(), async () =>
    new Response(stream, { headers: { "Content-Type": "application/json" } }));
  assert.equal(result.body, body);
});

test("Um resultado já vencido é descartado mesmo antes da execução do timer", async t => {
  const clock = t.mock.method(performance, "now", () => 0);
  const pending = executeHttpRequest(config(), request, createRequestContext(), async () => {
    clock.mock.mockImplementation(() => 5001);
    return response();
  });
  await assert.rejects(pending, fault("UPSTREAM_TIMEOUT"));
});

for (const status of [400, 401, 403, 404, 409, 429, 500, 503]) {
  test(`Erro HTTP ${status} não é sucesso vazio nem repete a chamada`, async () => {
    let calls = 0, cancelled = false;
    const stream = new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } });
    await assert.rejects(executeHttpRequest(config(), request, createRequestContext(), async () => { calls++; return new Response(stream, { status }); }), error => fault("UPSTREAM_HTTP_ERROR")(error) && (error as BffFault).upstreamStatus === status); assert.equal(calls, 1); assert.equal(cancelled, true);
  });
}

test("Content-Type inesperado e UTF-8 inválido falham com erro seguro", async () => {
  for (const result of [new Response("<html>synthetic</html>", { headers: { "Content-Type": "text/html" } }), new Response("{}"), new Response(new Uint8Array([0xc3, 0x28]), { headers: { "Content-Type": "application/json" } })]) await assert.rejects(executeHttpRequest(config(), request, createRequestContext(), async () => result), fault("UPSTREAM_RESPONSE_INVALID"));
});

test("Resposta excessiva é rejeitada pelo header e por bytes reais mesmo sem Content-Length", async () => {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(3)); c.enqueue(new Uint8Array(3)); }, cancel() { cancelled = true; } });
  await assert.rejects(executeHttpRequest(config({ BFF_HTTP_MAX_RESPONSE_BYTES: "5" }), request, createRequestContext(), async () => new Response(stream, { headers: { "Content-Type": "application/json" } })), fault("UPSTREAM_RESPONSE_TOO_LARGE")); assert.equal(cancelled, true);
  await assert.rejects(executeHttpRequest(config({ BFF_HTTP_MAX_RESPONSE_BYTES: "5" }), request, createRequestContext(), async () => new Response("{}", { headers: { "Content-Type": "application/json", "Content-Length": "6" } })), fault("UPSTREAM_RESPONSE_TOO_LARGE"));
});

test("Sinal já cancelado não inicia fetch", async () => {
  const controller = new AbortController(); controller.abort(); let calls = 0;
  await assert.rejects(executeHttpRequest(config(), request, createRequestContext(), async () => { calls++; return response(); }, controller.signal), error => fault("REQUEST_CANCELLED")(error) && (error as BffFault).outcome === "not-started"); assert.equal(calls, 0);
});

test("Cancelamento durante fetch encerra espera mesmo com transporte não cooperativo", async () => {
  const controller = new AbortController(); let outbound: AbortSignal | undefined;
  const pending = executeHttpRequest(config(), request, createRequestContext(), (_url, init) => { outbound = init.signal as AbortSignal; return new Promise(() => {}); }, controller.signal);
  const rejected = assert.rejects(pending, error => fault("REQUEST_CANCELLED")(error) && (error as BffFault).outcome === "unknown"); controller.abort(); await rejected;
  assert.equal(outbound?.aborted, true); assert.equal(getEventListeners(controller.signal, "abort").length, 0);
});

test("Deadline inclui espera pelos headers, sem retry", async () => {
  let calls = 0; let outbound: AbortSignal | undefined;
  await assert.rejects(executeHttpRequest(config({ BFF_CATALOG_TIMEOUT_MS: "10" }), request, createRequestContext(), (_url, init) => { calls++; outbound = init.signal as AbortSignal; return new Promise(() => {}); }), fault("UPSTREAM_TIMEOUT")); assert.equal(calls, 1); assert.equal(outbound?.aborted, true);
});

test("Cancelamento de uma leitura não altera outra requisição concorrente", async () => {
  const first = new AbortController(); let cancelFirst = false;
  let started: () => void = () => {}; const ready = new Promise<void>(resolve => { started = resolve; });
  const pending = executeHttpRequest(config(), request, createRequestContext(), async () => { started(); return new Response(new ReadableStream({ cancel() { cancelFirst = true; } }), { headers: { "Content-Type": "application/json" } }); }, first.signal);
  await ready; await new Promise(resolve => setImmediate(resolve));
  const rejected = assert.rejects(pending, fault("REQUEST_CANCELLED"));
  const second = await executeHttpRequest(config(), request, createRequestContext(), async () => response('{"independent":true}'));
  first.abort(); await rejected;
  assert.equal(cancelFirst, true); assert.equal(second.body, '{"independent":true}'); assert.equal(getEventListeners(first.signal, "abort").length, 0);
});

test("Deadline inclui leitura do corpo e cancela stream; listener externo é removido", async () => {
  const controller = new AbortController(); let cancelled = false;
  await assert.rejects(executeHttpRequest(config({ BFF_CATALOG_TIMEOUT_MS: "10" }), request, createRequestContext(), async () => new Response(new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new TextEncoder().encode("{")); }, cancel() { cancelled = true; } }), { headers: { "Content-Type": "application/json" } }), controller.signal), fault("UPSTREAM_TIMEOUT")); assert.equal(cancelled, true); assert.equal(getEventListeners(controller.signal, "abort").length, 0);
});

test("Resposta tardia após deadline é descartada e seu stream é cancelado", async () => {
  let finish: (response: Response) => void = () => {}; let cancelled = false;
  const pending = executeHttpRequest(config({ BFF_CATALOG_TIMEOUT_MS: "10" }), request, createRequestContext(), () => new Promise(resolve => { finish = resolve; }));
  await assert.rejects(pending, fault("UPSTREAM_TIMEOUT")); finish(new Response(new ReadableStream({ cancel() { cancelled = true; } }), { headers: { "Content-Type": "application/json" } }));
  await new Promise(resolve => setImmediate(resolve)); assert.equal(cancelled, true);
});

test("Falha de rede não vaza causa/URL e remove recursos sem repetir", async () => {
  const controller = new AbortController(); let calls = 0;
  await assert.rejects(executeHttpRequest(config(), request, createRequestContext(), async () => { calls++; throw new Error("synthetic-secret http://private.invalid/trace"); }, controller.signal), error => {
    assert.ok(fault("UPSTREAM_UNAVAILABLE")(error)); assert.ok(!String(error).includes("synthetic-secret")); return true;
  }); assert.equal(calls, 1); assert.equal(getEventListeners(controller.signal, "abort").length, 0);
});

test("Contrato público ignora erro/correlação arbitrários e não serializa stack/causa", () => {
  const context = createRequestContext(); const safe = toSafeBffError(new Error("synthetic-secret"), context);
  assert.deepEqual(safe, { code: "INTERNAL_ERROR", correlationId: context.correlationId, outcome: "unknown" });
  assert.ok(isCorrelationId(toSafeBffError({}, { correlationId: "unsafe" }).correlationId));
});

test("Fronteira de uso real permanece bloqueada antes de fetch global", async () => {
  await assert.rejects(requestUpstream(config(), request, createRequestContext()), fault("INTEGRATION_DISABLED"));
  const forged = { ...config(), integrationEnabled: true } as unknown as ReturnType<typeof config>;
  await assert.rejects(requestUpstream(forged, request, createRequestContext()), fault("INTEGRATION_DISABLED"));
});
