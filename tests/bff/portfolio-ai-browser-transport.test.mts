import assert from "node:assert/strict";
import test from "node:test";
import { publicChatTransport } from "../../src/lib/public-chat-transport.ts";

const conversationId = "e8b6eb57-756f-48cd-adf1-fe7ac3be1e10";
const correlationId = "5f0ba279-3568-4a4a-982b-3a8f88dd7fa0";

test("o navegador usa apenas o BFF, com IDs de turno distintos e sinal de cancelamento", async context => {
  const calls: RequestInit[] = [];
  context.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    assert.equal(path, "/api/portfolio-ai/chat");
    calls.push(init);
    const command = JSON.parse(String(init.body));
    if (command.kind === "open") return Response.json({ conversationId });
    if (command.kind === "close") return new Response(null, { status: 204 });
    return Response.json({ text: "Resposta de TEST.", correlationId });
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await publicChatTransport.open(signal), { conversationId });
  assert.deepEqual(await publicChatTransport.send(conversationId, "Pergunta sintética", signal),
    { text: "Resposta de TEST.", correlationId });
  await publicChatTransport.send(conversationId, "Pergunta sintética", signal);
  await publicChatTransport.close(conversationId);
  const commands = calls.map(call => JSON.parse(String(call.body)));
  assert.notEqual(commands[1].turnId, commands[2].turnId);
  assert.equal(calls[1].signal, signal);
  assert.ok(calls.every(call => call.credentials === "same-origin" && call.cache === "no-store" && call.redirect === "error"));
  assert.equal(calls[3].keepalive, true);
});

test("códigos desconhecidos e respostas com campos extras recebem tratamento seguro", async context => {
  const queue = [
    Response.json({ code: "MENSAGEM_INTERNA", correlationId, outcome: "unknown" }, { status: 502 }),
    Response.json({ text: "Resposta", correlationId, internal: "CANARIO" }),
    new Response("CANARIO", { status: 500 }),
  ];
  context.mock.method(globalThis, "fetch", async () => queue.shift());
  const signal = new AbortController().signal;
  assert.deepEqual(await publicChatTransport.send(conversationId, "Teste", signal),
    { code: "INTERNAL_ERROR", correlationId, outcome: "unknown" });
  await assert.rejects(publicChatTransport.send(conversationId, "Teste", signal));
  await assert.rejects(publicChatTransport.open(signal));
});
