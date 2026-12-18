import assert from "node:assert/strict";
import test from "node:test";
import { readServerConfig } from "../../src/server/config/environment.ts";
import type { requestUpstream } from "../../src/server/http/client.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { createPortfolioChat } from "../../src/server/portfolio-ai/chat.ts";

const policy = { lifetimeMs: 50_000, idleMs: 10_000, maxConversations: 8, maxPerOwner: 4, maxConcurrent: 2, maxTurns: 3 };
const config = readServerConfig({ BFF_ENV: "dev" });
const context = createRequestContext();
const text = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;
const via = (fetch: HttpFetch) => ({
  transport: (...[config, request, context, signal]: Parameters<typeof requestUpstream>) =>
    executeHttpRequest(config, request, context, fetch, signal),
});

test("Chat envia texto completo e IDs de sessão diferentes entre usuários e conversas", async () => {
  const seen: Array<{ id: string | null; body: unknown }> = [];
  const content = "  Resposta sintética\n<script>texto inerte</script>\n";
  const chat = createPortfolioChat(config, policy, via(async (url, init) => {
    assert.equal(url, "http://127.0.0.1:8081/portfolio");
    assert.equal(init.method, "POST");
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "manual");
    const headers = new Headers(init.headers);
    assert.equal(headers.get("Content-Type"), "text/plain; charset=utf-8");
    assert.equal(headers.get("Cookie"), null);
    seen.push({ id: headers.get("Session-Id"), body: init.body });
    return text(content);
  }));
  const first = chat.open("owner-a");
  const second = chat.open("owner-a");
  const anotherOwner = chat.open("owner-b");
  await assert.rejects(chat.send("owner-b", first, "Pare", context), fault("CONVERSATION_UNAVAILABLE"));
  assert.throws(() => chat.close("owner-a", anotherOwner), fault("CONVERSATION_UNAVAILABLE"));
  assert.deepEqual(await chat.send("owner-a", first, "Pergunta original 😀", context), { text: content });
  await chat.send("owner-a", first, "Continuação", context);
  await chat.send("owner-a", second, "Outra aba", context);
  await chat.send("owner-b", anotherOwner, "Outro usuário", context);
  assert.deepEqual(seen.map(call => call.body), ["Pergunta original 😀", "Continuação", "Outra aba", "Outro usuário"]);
  assert.equal(seen[0].id, seen[1].id);
  assert.notEqual(seen[0].id, first);
  assert.notEqual(seen[2].id, second);
  assert.equal(new Set(seen.map(call => call.id)).size, 3);
  await assert.rejects(chat.send("owner-a", seen[0].id!, "ID do Java", context), fault("CONVERSATION_UNAVAILABLE"));
});

test("Validação local de entrada, UTF-16 e bytes bloqueia payloads sem efeitos", async () => {
  let calls = 0;
  const chat = createPortfolioChat(config, policy, via(async () => { calls++; return text("Synthetic"); }));
  const id = chat.open("owner");
  for (const bad of ["", " \u001c\u2008", "😀".repeat(2000) + "a", "\uD800", { text: "Synthetic", sessionId: "injected" }]) {
    await assert.rejects(chat.send("owner", id, bad, context), fault("REQUEST_INVALID"));
  }
  assert.equal(calls, 0);
  await chat.send("owner", id, "😀".repeat(2000), context);
  assert.equal(calls, 1);
});

test("Concorrência global e por conversa, quota de turnos e capacidade de conversas", async () => {
  let reply: (response: Response) => void = () => {};
  let wait = true;
  const limits = { ...policy, maxConcurrent: 1, maxTurns: 1, maxConversations: 2, maxPerOwner: 1 };
  const chat = createPortfolioChat(config, limits, via(() => wait ? new Promise(resolve => { reply = resolve; }) : Promise.resolve(text("Synthetic"))));
  const a = chat.open("a");
  const b = chat.open("b");
  assert.throws(() => chat.open("a"), fault("CAPACITY_EXCEEDED"));
  assert.throws(() => chat.open("c"), fault("CAPACITY_EXCEEDED"));
  const pending = chat.send("a", a, "Synthetic", context);
  await assert.rejects(chat.send("a", a, "Duplicate", context), fault("CAPACITY_EXCEEDED"));
  await assert.rejects(chat.send("b", b, "Too many", context), fault("CAPACITY_EXCEEDED"));
  reply(text("Synthetic"));
  await pending;
  wait = false;
  await assert.rejects(chat.send("a", a, "Second", context), fault("CAPACITY_EXCEEDED"));
  await chat.send("b", b, "First", context);
  chat.close("a", a);
  assert.ok(chat.open("c"));
});

test("TTL absoluto, inatividade e nova conversa descartam a associação anterior", async () => {
  let time = 0;
  const chat = createPortfolioChat(config, { ...policy, lifetimeMs: 30, idleMs: 10 }, {
    ...via(async () => text("Synthetic")), now: () => time,
  });
  const initial = chat.open("owner");
  time = 10;
  await assert.rejects(chat.send("owner", initial, "Expired", context), fault("CONVERSATION_UNAVAILABLE"));
  const fresh = chat.open("owner");
  assert.notEqual(initial, fresh);
  for (time of [17, 25, 33]) await chat.send("owner", fresh, "Synthetic", context);
  time = 40;
  await assert.rejects(chat.send("owner", fresh, "Absolute TTL", context), fault("CONVERSATION_UNAVAILABLE"));
});

test("Expiração entre a validação da conversa e o envio impede a chamada ao Java", async () => {
  const times = [0, 29, 30];
  let calls = 0;
  const chat = createPortfolioChat(config, { ...policy, lifetimeMs: 30, idleMs: 30 }, {
    ...via(async () => { calls++; return text("Synthetic"); }), now: () => times.shift()!,
  });
  const id = chat.open("owner");
  await assert.rejects(chat.send("owner", id, "Expired", context), fault("CONVERSATION_UNAVAILABLE"));
  assert.equal(calls, 0);
});

test("Cancelamento não confirma execução remota nem permite resposta tardia após fechar ou trocar de conversa", async () => {
  let reply: (response: Response) => void = () => {};
  let outbound: AbortSignal | null | undefined;
  const chat = createPortfolioChat(config, policy, via((_url, init) => {
    outbound = init.signal;
    if (init.body === "New") return Promise.resolve(text("Only new"));
    return new Promise(resolve => { reply = resolve; });
  }));
  const original = chat.open("owner");
  const pending = chat.send("owner", original, "Old", context);
  const rejected = assert.rejects(pending, error => error instanceof BffFault && error.code === "REQUEST_CANCELLED" && error.outcome === "unknown");
  chat.close("owner", original);
  await rejected;
  assert.equal(outbound?.aborted, true);
  const fresh = chat.open("owner");
  reply(text("Late"));
  assert.deepEqual(await chat.send("owner", fresh, "New", context), { text: "Only new" });
  await assert.rejects(chat.send("owner", original, "Old", context), fault("CONVERSATION_UNAVAILABLE"));
});

test("HTTP 400/413/500/502/503 e resposta inválida não expõem texto Java nem reutilizam a memória", async () => {
  for (const status of [400, 413, 500, 502, 503]) {
    let calls = 0;
    const chat = createPortfolioChat(config, policy, via(async () => { calls++; return text("private", status); }));
    const id = chat.open("owner");
    await assert.rejects(chat.send("owner", id, "Synthetic", context), error => {
      assert.ok(error instanceof BffFault);
      assert.equal(error.upstreamStatus, status);
      assert.deepEqual(toSafeBffError(error, context), { code: "UPSTREAM_HTTP_ERROR", correlationId: context.correlationId, outcome: "unknown" });
      assert.doesNotMatch(String(error), /private/);
      return true;
    });
    await assert.rejects(chat.send("owner", id, "Will not retry", context), fault("CONVERSATION_UNAVAILABLE"));
    assert.equal(calls, 1);
  }
  for (const response of [text(" "), Response.json({ text: "Synthetic" }), text("Synthetic", 201)]) {
    const chat = createPortfolioChat(config, policy, via(async () => response));
    await assert.rejects(chat.send("owner", chat.open("owner"), "Synthetic", context), fault("UPSTREAM_RESPONSE_INVALID"));
  }
});

test("Prazo, indisponibilidade e integração desabilitada não produzem replay", async () => {
  let calls = 0;
  const short = readServerConfig({ BFF_ENV: "dev", BFF_CHAT_TIMEOUT_MS: "10" });
  for (const [fetch, code] of [
    [async () => { calls++; return new Promise<Response>(() => {}); }, "UPSTREAM_TIMEOUT"],
    [async () => { calls++; throw new Error("private"); }, "UPSTREAM_UNAVAILABLE"],
  ] as const) {
    const chat = createPortfolioChat(short, policy, via(fetch));
    const id = chat.open("owner");
    await assert.rejects(chat.send("owner", id, "Synthetic", context), fault(code));
    await assert.rejects(chat.send("owner", id, "Synthetic", context), fault("CONVERSATION_UNAVAILABLE"));
  }
  assert.equal(calls, 2);
  const blocked = createPortfolioChat(config, policy);
  const id = blocked.open("owner");
  await assert.rejects(blocked.send("owner", id, "Synthetic", context), fault("INTEGRATION_DISABLED"));
});
