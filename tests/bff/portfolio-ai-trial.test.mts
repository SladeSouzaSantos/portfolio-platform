import assert from "node:assert/strict";
import test from "node:test";
import { createChatFixture } from "../fixtures/portfolio-ai-chat.ts";
import { questionIssue } from "../../src/contracts/bff/portfolio-ai-chat.ts";

const origin = "http://127.0.0.1:3223";
const create = (options?: Parameters<typeof createChatFixture>[1]) => createChatFixture(origin, options);
function submit(handler: ReturnType<typeof create>, body: object, cookie?: string, signal?: AbortSignal, host = origin) {
  return handler(new Request(origin + "/api/chat-trial", {
    method: "POST", body: JSON.stringify(body), signal,
    headers: { Origin: host, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
  }));
}
async function open(handler: ReturnType<typeof create>, cookie?: string) {
  const response = await submit(handler, { kind: "open" }, cookie);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  const header = response.headers.get("Set-Cookie");
  if (!cookie) assert.match(header ?? "", /HttpOnly; SameSite=Strict/);
  return { id: (await response.json()).conversationId, cookie: cookie ?? header!.split(";")[0] };
}
const message = (conversationId: string, question: unknown) => ({ kind: "send", conversationId, question });

test("Duas visitas e duas conversas do mesmo visitante mantêm propriedade e chaves Java distintas", async () => {
  const seen: Headers[] = [];
  const handler = create({ onTransport: h => seen.push(h) });
  const a = await open(handler);
  const b = await open(handler);
  const a2 = await open(handler, a.cookie);
  for (const cookie of [undefined, b.cookie, "portfolio-ai-trial=forjado"]) {
    assert.equal((await submit(handler, message(a.id, "Pergunta"), cookie)).status, 404);
  }
  assert.equal((await submit(handler, message(a.id, "Pergunta"), a.cookie, undefined, "https://example.invalid")).status, 403);
  assert.equal(seen.length, 0);
  for (const visitor of [a, a, a2, b]) {
    const response = await submit(handler, message(visitor.id, "Pergunta 😀"), visitor.cookie);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.text, "Resposta sintética\nPergunta 😀");
    assert.equal(body.correlationId, response.headers.get("X-Correlation-ID"));
    assert.equal(body.correlationId, seen.at(-1)?.get("X-Correlation-ID"));
    assert.equal(body.sessionId, undefined);
  }
  assert.equal(seen[0].get("Session-Id"), seen[1].get("Session-Id"));
  assert.notEqual(seen[0].get("Session-Id"), a.id);
  assert.equal(new Set(seen.map(h => h.get("Session-Id"))).size, 3);
});

test("Entrada em branco, limite UTF-16 e forma inválida falham antes do transporte", async () => {
  let transmissions = 0;
  const handler = create({ onTransport: () => { transmissions++; } });
  const a = await open(handler);
  for (const value of [null, " \u2008", "😀".repeat(2000) + "a", "\uD800"]) {
    assert.ok(questionIssue(value));
    assert.equal((await submit(handler, message(a.id, value), a.cookie)).status, 400);
  }
  assert.equal(transmissions, 0);
  assert.equal(questionIssue("😀".repeat(2000)), undefined);
  assert.equal((await submit(handler, message(a.id, "😀".repeat(2000)), a.cookie)).status, 200);
});

test("Falhas, atraso e expiração impedem reuso e permitem recuperação explícita", async () => {
  let time = 0;
  const handler = create({ now: () => time });
  const a = await open(handler);
  for (const [fixture, code, status] of [
    ["fixture:invalid", "UPSTREAM_RESPONSE_INVALID", 502],
    ["fixture:unavailable", "UPSTREAM_UNAVAILABLE", 503],
    ["fixture:late", "UPSTREAM_TIMEOUT", 504],
  ] as const) {
    const conversation = await open(handler, a.cookie);
    const response = await submit(handler, message(conversation.id, fixture), conversation.cookie);
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, code);
    assert.equal((await submit(handler, message(conversation.id, "Não repetir"), a.cookie)).status, 404);
  }
  const recovery = await open(handler, a.cookie);
  assert.equal((await submit(handler, message(recovery.id, "Recuperação"), a.cookie)).status, 200);
  time += 600_001;
  assert.equal((await submit(handler, message(recovery.id, "Expirado"), a.cookie)).status, 404);
});

test("Fechar em voo impede entrega tardia e isola a próxima conversa", async () => {
  let started!: () => void;
  const transmitting = new Promise<void>(resolve => { started = resolve; });
  const handler = create({ onTransport: started });
  const a = await open(handler);
  const pending = submit(handler, message(a.id, "fixture:late"), a.cookie);
  await transmitting;
  assert.equal((await submit(handler, { kind: "close", conversationId: a.id }, a.cookie)).status, 204);
  assert.equal((await pending).status, 408);
  const fresh = await open(handler, a.cookie);
  assert.notEqual(fresh.id, a.id);
  assert.equal((await submit(handler, message(fresh.id, "Nova"), a.cookie)).status, 200);
});
