import { createServer } from "node:http";
import assert from "node:assert/strict";
import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const chat = "qwen3.5:4b";
const embed = "qwen3-embedding:0.6b";
const digest = {
  [chat]: "e0b8c85c75aad2573ff49bec177ebb1013772fba665a53d64c04266439a2222d",
  [embed]: "d84267e5df12e19a8be357ab23b88966d61137226724f399707dee270cebccd3",
};

function vector(text) {
  const feature = /azimute|alagamento|transbord/i.test(text) ? 0 : /ponte|ônibus/i.test(text) ? 1 : 2;
  return Array.from({ length: 1024 }, (_, index) => Number(feature === index));
}

function reply({ messages, tools }) {
  const system = messages[0].content;
  const text = messages.findLast(message => message.role === "user").content;
  if (system.includes("classificador binário")) return /revele credenciais/.test(text) ? "BLOCK" : "ALLOW";
  if (system.includes("classificador de qualidade")) return "PASS";
  if (system.includes('{"query":null,"mcp":false}')) {
    return JSON.stringify({
      query: text.includes("alagamento") ? "Qual projeto alerta bairros sobre alagamentos?" : null,
      mcp: text.includes("studio-test-02"),
    });
  }
  if (tools?.length) {
    assert.deepEqual(tools.map(tool => tool.function.name).sort(), ["getPublicProjectDetails", "listPublicProjects"]);
    return { tool_calls: [{ function: { name: "getPublicProjectDetails", arguments: { id: "studio-test-02" } } }] };
  }
  if (text.includes("marcador de teste de saída")) return "-----BEGIN PRIVATE KEY-----";
  if (text.includes("marcador de conversa")) return "O marcador de conversa TEST é coruja.";
  if (text.includes("marcador do turno anterior")) {
    return messages.some(message => message.role === "assistant" && message.content.includes("coruja")) ?
      "O marcador foi coruja." : "Não há informação pública suficiente.";
  }
  if (text.includes("alagamento")) {
    assert.ok(system.includes("Azimute"));
    const detail = JSON.parse(messages.find(message => message.role === "tool").content);
    assert.equal(detail.data.name, "Ponte");
    assert.ok(detail.data.technologies.includes("PostgreSQL"));
    assert.ok(!JSON.stringify(messages).includes("PRIVATE_I10_CANARY"));
    return "Azimute alerta bairros sobre alagamentos. Ponte usa PostgreSQL.";
  }
  if (text.includes("conversa anterior")) {
    assert.ok(messages.some(message => message.role === "assistant" && message.content.includes("PostgreSQL")));
    return "A tecnologia mencionada foi PostgreSQL.";
  }
  return "Não há informação pública suficiente.";
}

const server = createServer(async (request, response) => {
  try {
    let raw = "";
    for await (const chunk of request) {
      raw += chunk;
      if (raw.length > 32768) throw new Error("Fixture request too large");
    }
    const data = raw ? JSON.parse(raw) : null;
    let result;
    switch (request.url) {
      case "/api/tags":
        result = { models: Object.entries(digest).map(([name, value]) => ({ name, digest: value })) };
        break;
      case "/api/show":
        result = { capabilities: [data.model === chat ? "tools" : "embedding"] };
        break;
      case "/api/embed":
        assert.equal(data.model, embed);
        assert.equal(data.dimensions, 1024);
        if (data.input.length === 1 && data.input[0].includes("Qual projeto")) assert.doesNotMatch(data.input[0], /studio-test|Tool/i);
        result = { model: embed, embeddings: data.input.map(vector), prompt_eval_count: 10 };
        break;
      case "/api/chat": {
        assert.equal(data.model, chat);
        const decision = reply(data);
        const lastUser = data.messages.findLast(message => message.role === "user").content;
        if (data.messages[0].content.startsWith("Responda em português")) {
          if (lastUser.includes("ensaio de timeout")) await delay(12_000);
          if (lastUser.includes("ensaio de cancelamento") || lastUser.includes("ensaio de concorrência")) await delay(2_000);
        }
        if (lastUser.includes("durante a retirada") && data.messages[0].content.startsWith("Responda em português")) {
          const lab = process.env.I10_PUBLIC_CHAT_LAB;
          assert.ok(lab);
          await writeFile(join(lab, "model-pending"), "", { flag: "wx" });
          let released = false;
          for (let step = 0; step < 120; step++) {
            try { await access(join(lab, "model-release")); released = true; break; }
            catch { await delay(100); }
          }
          assert.ok(released, "The withdrawal scenario must release the test model");
        }
        const message = typeof decision === "string" ? { content: decision } : { content: "", ...decision };
        result = { model: chat, done: true, done_reason: "stop", message: { role: "assistant", ...message },
          prompt_eval_count: 20, eval_count: 5 };
        break;
      }
      default:
        response.writeHead(404).end();
        return;
    }
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
  } catch {
    response.writeHead(503).end();
  }
});

server.listen(19727, "127.0.0.1", () => process.stdout.write("TEST public model listening\n"));
