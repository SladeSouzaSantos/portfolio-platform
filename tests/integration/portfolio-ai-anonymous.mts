import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, request as httpsRequest, type RequestOptions } from "node:https";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { anonymousTestCookie, createAnonymousChatTest } from "../fixtures/portfolio-ai-anonymous.ts";

assert.equal(process.env.ANON_SESSION_TEST_RUN, "true");
const quotas = process.env.ANON_SESSION_TEST_LAB === "quotas";
export const root = resolve("infra/identity/.local", quotas ? "i10-quotas" : "i10-sessions");
const keys = resolve(root, "tls");
const ca = readFileSync(resolve(keys, "ca.crt"));
export const material = (name: string) => ({
  ca, cert: readFileSync(resolve(keys, name + ".crt")), key: readFileSync(resolve(keys, name + ".key")),
});
const uri = (port: number) => `https://127.0.0.1:${port}`;

function serve(port: number) {
  assert.ok([19621, 19622].includes(port));
  const handler = createAnonymousChatTest(uri(port), port + 3, material("session-test-bff"));
  const tls = material("server");
  const server = createServer({ cert: tls.cert, key: tls.key }, async (incoming, outgoing) => {
    const controller = new AbortController();
    outgoing.once("close", () => { if (!outgoing.writableFinished) controller.abort(); });
    try {
      const init: RequestInit & { duplex?: "half" } = {
        headers: incoming.headers as HeadersInit, method: incoming.method, signal: controller.signal,
      };
      if (incoming.method === "POST") {
        init.body = Readable.toWeb(incoming) as ReadableStream<Uint8Array>;
        init.duplex = "half";
      }
      const response = await handler(new Request(uri(port) + incoming.url, init));
      if (!outgoing.destroyed) {
        outgoing.writeHead(response.status, Object.fromEntries(response.headers));
        outgoing.end(Buffer.from(await response.arrayBuffer()));
      }
    } catch {
      if (!outgoing.destroyed) { outgoing.writeHead(500); outgoing.end(); }
    }
  });
  server.listen(port, "127.0.0.1", () => console.log("TEST BFF listener ready"));
}

interface Reply {
  status: number;
  cookie?: string;
  correlation?: string;
  retryAfter?: string;
  payload?: { conversationId?: string; text?: string; correlationId?: string; code?: string; outcome?: string };
}

export function call(port: number, input: object, cookie?: string, extra: RequestOptions = {}, path = "/api/chat-session-trial") {
  const body = JSON.stringify(input);
  return new Promise<Reply>((done, fail) => {
    const request = httpsRequest(uri(port) + path, {
      method: "POST", ca, agent: false, rejectUnauthorized: true, signal: AbortSignal.timeout(6000),
      ...extra, headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body),
        Origin: uri(port), "Sec-Fetch-Site": "same-origin", ...(cookie ? { Cookie: cookie } : {}), ...extra.headers },
    }, response => {
      const chunks: Buffer[] = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("error", fail);
      response.on("end", () => {
        try {
          const text = Buffer.concat(chunks).toString("utf8");
          done({ status: response.statusCode ?? 502, cookie: response.headers["set-cookie"]?.[0],
            correlation: typeof response.headers["x-correlation-id"] === "string" ? response.headers["x-correlation-id"] : undefined,
            retryAfter: typeof response.headers["retry-after"] === "string" ? response.headers["retry-after"] : undefined,
            ...(text ? { payload: JSON.parse(text) } : {}) });
        } catch { fail(new Error("Invalid TEST response")); }
      });
    });
    request.on("error", fail);
    request.end(body);
  });
}

export function databaseTrial() {
  const container = readFileSync(resolve(root, "container.id"), "utf8").trim();
  assert.match(container, /^[a-f0-9]{64}$/);
  const docker = (args: string[]) => execFileSync("docker", args, { encoding: "utf8", windowsHide: true, timeout: 5000 });
  const [resource] = JSON.parse(docker(["inspect", container]));
  assert.equal(resource.Name, quotas ? "/i10-quota-pg" : "/i10-session-pg");
  assert.equal(resource.Config.Labels["io.portfolio.trial"], quotas ? "i10-quotas" : "i10-sessions");
  assert.ok(resource.Mounts.every((mount: { Type: string }) => mount.Type !== "volume"));
  const db = (sql: string) => docker(["exec", container, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
    "-U", "postgres", "-d", "i10_session_test", "-c", sql]).trim();
  return { db, pause: () => docker(["pause", container]), unpause: () => docker(["unpause", container]) };
}

export const visitorHash = (cookie: string) => createHash("sha256").update(cookie.substring(cookie.indexOf("=") + 1)).digest("hex");
export const send = (port: number, cookie: string, id: string, question: string, extra?: RequestOptions, turnId = randomUUID()) =>
  call(port, { kind: "send", conversationId: id, question, turnId }, cookie, extra);

async function matrix() {
  const {db} = databaseTrial();
  const existing = (id: string) => db(`SELECT count(*) FROM public_session.conversations WHERE id='${id}'`);
  const owner = visitorHash;
  const until = async (condition: () => boolean) => {
    const end = Date.now() + 5000;
    do {
      if (condition()) return;
      await pause(40);
    } while (Date.now() < end);
    assert.fail("Expected session state was not observed");
  };
  async function open(port: number, cookie?: string) {
    const result = await call(port, { kind: "open" }, cookie);
    assert.equal(result.status, 200);
    const id = result.payload?.conversationId;
    assert.ok(id && /^[0-9a-f-]{36}$/.test(id));
    if (!cookie) {
      assert.ok(result.cookie?.startsWith(anonymousTestCookie + "="), "Missing host-only cookie");
      assert.ok(result.cookie?.endsWith("; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=7200"), "Cookie protection missing");
      cookie = result.cookie!.split(";")[0];
      assert.ok(/^[A-Za-z0-9_-]{43}$/.test(cookie.split("=")[1]), "Invalid token format");
    } else {
      assert.equal(result.cookie, undefined);
    }
    return { cookie, id };
  }
  async function ok(port: number, cookie: string, id: string, query: string, expected: RegExp) {
    const result = await send(port, cookie, id, query);
    assert.equal(result.status, 200);
    assert.equal(result.correlation, result.payload?.correlationId);
    assert.deepEqual(Object.keys(result.payload ?? {}).sort(), ["correlationId", "text"]);
    assert.match(result.payload?.text ?? "", expected);
  }

  const initialRevision = db("SELECT revision FROM public_session.snapshot WHERE singleton");
  assert.equal(initialRevision, "1");
  const a = await open(19621);
  const b = await open(19622);
  const other = await open(19622, a.cookie);
  assert.notEqual(a.id, other.id);
  assert.equal(db(`SELECT count(*) FROM public_session.visitors WHERE owner='${owner(a.cookie)}'`), "1");
  assert.equal((await call(19621, { kind: "open" }, undefined, { headers: { Origin: "https://example.invalid" } })).status, 403);
  assert.equal((await call(19621, { kind: "open" }, a.cookie + "; " + b.cookie)).status, 403);
  assert.equal((await send(19622, anonymousTestCookie + "=" + "a".repeat(43), a.id, "fixture:forged")).status, 404);
  assert.equal((await send(19622, b.cookie, a.id, "fixture:cross", { headers: {
    "X-Visitor-SHA256": owner(a.cookie), "Session-Id": randomUUID(),
  } })).status, 404);
  assert.equal((await call(19621, { kind: "send", conversationId: a.id, question: "forged", turnId: randomUUID(), owner: "x" }, a.cookie)).status, 400);
  await assert.rejects(call(19624, { kind: "open" }, undefined, {}, "/sessions"));
  assert.equal((await call(19624, { kind: "open" }, undefined, material("session-test-observer"), "/sessions")).status, 403);
  console.log("PASS cookie seguro, origem, titularidade e fronteira mTLS");

  await ok(19621, a.cookie, a.id, "primeira-fixture", /revision=1 prior=- projects=/);
  await ok(19622, a.cookie, a.id, "segunda-fixture", /prior=primeira-fixture projects=/);
  await ok(19622, a.cookie, other.id, "outra-aba-fixture", /prior=- projects=/);
  await ok(19621, b.cookie, b.id, "outro-visitante-fixture", /prior=- projects=/);
  const reset = await call(19622, { kind: "reset", conversationId: a.id }, a.cookie);
  assert.equal(reset.status, 200);
  assert.equal(existing(a.id), "0");
  const resetId = reset.payload?.conversationId;
  assert.ok(resetId && /^[0-9a-f-]{36}$/.test(resetId));
  await ok(19621, a.cookie, resetId, "nova-fixture", /prior=- projects=/);
  await ok(19621, a.cookie, other.id, "continua-aba-fixture", /prior=outra-aba-fixture projects=/);
  console.log("PASS memória compartilhada entre réplicas, isolamento e nova conversa com descarte");

  const pending = send(19621, a.cookie, resetId, "fixture:hold");
  await until(() => db(`SELECT (ticket IS NOT NULL)::int FROM public_session.conversations WHERE id='${resetId}'`) === "1");
  assert.equal((await send(19622, a.cookie, resetId, "concorre-fixture")).status, 429);
  assert.equal((await pending).status, 200);
  const pendingRevoked = send(19621, a.cookie, resetId, "fixture:hold");
  await until(() => db(`SELECT (ticket IS NOT NULL)::int FROM public_session.conversations WHERE id='${resetId}'`) === "1");
  const revoked = await call(19622, { kind: "revoke" }, a.cookie);
  assert.equal(revoked.status, 204);
  assert.ok(revoked.cookie?.includes("Max-Age=0"), "Revocation must expire the cookie");
  assert.equal(existing(resetId), "0");
  assert.equal(existing(other.id), "0");
  assert.notEqual((await pendingRevoked).status, 200);
  assert.equal((await send(19621, a.cookie, resetId, "stale-fixture")).status, 404);
  await ok(19622, b.cookie, b.id, "continua-visitante-fixture", /prior=outro-visitante-fixture projects=/);
  console.log("PASS concorrência por conversa e revogação em outra réplica");

  const delayed = await open(19621, b.cookie);
  const started = performance.now();
  const timeout = await send(19621, b.cookie, delayed.id, "fixture:late");
  assert.equal(timeout.status, 504);
  assert.equal(timeout.payload?.outcome, "unknown");
  assert.ok(performance.now() - started < 3950, "Cumulative deadline exceeded");
  await until(() => existing(delayed.id) === "0");
  const canceled = await open(19622, b.cookie);
  const abort = new AbortController();
  const aborted = assert.rejects(send(19622, b.cookie, canceled.id, "fixture:late", { signal: abort.signal }));
  await until(() => db(`SELECT (ticket IS NOT NULL)::int FROM public_session.conversations WHERE id='${canceled.id}'`) === "1");
  abort.abort();
  await aborted;
  await until(() => existing(canceled.id) === "0");
  await pause(4300);
  assert.equal(existing(delayed.id), "0");
  assert.equal(existing(canceled.id), "0");
  const orphan = await open(19621, b.cookie);
  // Model a lost BFF by disconnecting its mTLS peer without issuing a cleanup request.
  const direct = httpsRequest(uri(19624) + "/portfolio", {
    ...material("session-test-bff"), agent: false, method: "POST",
    headers: {
      "Content-Type": "text/plain; charset=utf-8", "X-Correlation-ID": randomUUID(),
      "Session-Id": randomUUID(), "X-Visitor-SHA256": owner(b.cookie), "X-Test-Conversation": orphan.id,
      "X-Turn-Budget-Ms": "900",
    },
  }, response => response.resume());
  direct.on("error", () => {});
  const sentAt = performance.now();
  direct.end("fixture:late");
  await until(() => db(`SELECT (ticket IS NOT NULL)::int FROM public_session.conversations WHERE id='${orphan.id}'`) === "1");
  direct.destroy();
  await until(() => existing(orphan.id) === "0");
  assert.ok(performance.now() - sentAt < 3500, "Orphan cleanup must precede the late worker");
  const unconfirmed = await open(19622, b.cookie);
  await new Promise<void>((done, failure) => {
    const request = httpsRequest(uri(19625) + "/portfolio", {
      ...material("session-test-bff"), agent: false, method: "POST",
      headers: {
        "Content-Type": "text/plain; charset=utf-8", "X-Correlation-ID": randomUUID(),
        "Session-Id": randomUUID(), "X-Visitor-SHA256": owner(b.cookie), "X-Test-Conversation": unconfirmed.id,
        "X-Turn-Budget-Ms": "3000",
      },
    }, response => {
      assert.equal(response.statusCode, 200);
      response.resume();
      response.on("end", done);
      response.on("error", failure);
    });
    request.on("error", failure);
    request.end("memoria-nao-confirmada-fixture");
  });
  assert.equal(db(`SELECT ((history IS NOT NULL) AND (ticket IS NOT NULL))::int FROM public_session.conversations WHERE id='${unconfirmed.id}'`), "1");
  await until(() => existing(unconfirmed.id) === "0");
  console.log("PASS prazo cumulativo, cancelamento e ausência de escrita tardia");

  const stale = send(19621, b.cookie, b.id, "fixture:hold");
  await until(() => db(`SELECT (ticket IS NOT NULL)::int FROM public_session.conversations WHERE id='${b.id}'`) === "1");
  db("UPDATE public_session.snapshot SET revision=revision+1 WHERE singleton");
  assert.notEqual((await stale).status, 200);
  assert.equal((await send(19622, b.cookie, b.id, "versao-antiga-fixture")).status, 404);
  await until(() => existing(b.id) === "0");
  const freshRevision = await open(19622, b.cookie);
  await ok(19622, b.cookie, freshRevision.id, "versao-atual-fixture", /revision=2 prior=- projects=project-2-0,project-2-1,project-2-2$/);
  db("DELETE FROM public_session.snapshot WHERE singleton");
  assert.equal((await send(19621, b.cookie, freshRevision.id, "origem-indisponivel-fixture")).status, 503);
  db("INSERT INTO public_session.snapshot VALUES (true, 3)");
  await until(() => existing(freshRevision.id) === "0");
  console.log("PASS revisão obsoleta invalida execução e memória nas duas réplicas");

  const idle = await open(19621);
  await ok(19621, idle.cookie, idle.id, "inatividade-fixture", /prior=-/);
  db(`UPDATE public_session.visitors SET last_used=clock_timestamp()-interval '31 minutes' WHERE owner='${owner(idle.cookie)}'`);
  assert.equal((await send(19622, idle.cookie, idle.id, "expirada-fixture")).status, 404);
  await until(() => existing(idle.id) === "0");
  const absolute = await open(19622);
  await ok(19622, absolute.cookie, absolute.id, "idade-fixture", /prior=-/);
  db(`UPDATE public_session.visitors SET created_at=clock_timestamp()-interval '121 minutes',last_used=clock_timestamp() WHERE owner='${owner(absolute.cookie)}'`);
  assert.equal((await send(19621, absolute.cookie, absolute.id, "duracao-fixture")).status, 404);
  await until(() => existing(absolute.id) === "0");
  assert.equal(await db("SELECT count(*) FROM public_session.conversations WHERE history LIKE '%primeira-fixture%'"), "0");
  console.log("PASS expiração por inatividade e absoluta com exclusão efetiva da memória");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "serve") serve(Number(process.argv[3]));
  else if (process.argv[2] === "test") await matrix();
  else throw new Error("TEST mode required");
}
