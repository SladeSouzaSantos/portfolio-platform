import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { request } from "node:https";
import { resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { call, databaseTrial, material, root, send, visitorHash } from "./portfolio-ai-anonymous.mts";

assert.equal(process.env.ANON_SESSION_TEST_LAB, "quotas");
const { db, pause: pauseDb, unpause } = databaseTrial();
const first = 19621;
const second = 19622;
const marker = resolve(root, "restart.json");
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
type Visitor = { id: string; cookie: string };

function reset(policy = "") {
  db(`DELETE FROM public_session.visitors; DELETE FROM public_session.quota_turns; DELETE FROM public_session.quota_rates;
      UPDATE public_session.snapshot SET revision=1;
      UPDATE public_session.quota_policy SET starts_per_minute=100,sends_per_minute=100,owner_per_minute=100,
        concurrent_turns=4,global_tokens=50000,global_cost=16000,owner_tokens=6000,owner_cost=2400;
      ${policy ? "UPDATE public_session.quota_policy SET " + policy : ""}`);
}

async function until(condition: () => boolean) {
  const deadline = performance.now() + 7000;
  do {
    if (condition()) return;
    await pause(35);
  } while (performance.now() < deadline);
  assert.fail("Expected quota state was not observed");
}

async function stableMinute() {
  const remaining = Number(db("SELECT 60-(extract(epoch from clock_timestamp())::bigint%60)"));
  if (remaining < 6) await pause((remaining + 1) * 1000);
}

async function open(port: number, cookie?: string) {
  const result = await call(port, { kind: "open" }, cookie);
  assert.equal(result.status, 200, result.payload?.code);
  const id = result.payload?.conversationId;
  const secret = cookie ?? result.cookie?.split(";")[0];
  assert.ok(id && idPattern.test(id) && secret);
  return { id, cookie: secret };
}

async function ask(port: number, visitor: Visitor, text = "pergunta-fixture") {
  return send(port, visitor.cookie, visitor.id, text);
}

async function ok(port: number, visitor: Visitor, text?: string) {
  const result = await ask(port, visitor, text);
  assert.equal(result.status, 200, result.payload?.code);
  return result;
}

function refused(result: Awaited<ReturnType<typeof call>>, delay?: "minute" | "hour") {
  assert.equal(result.status, 429, result.payload?.code);
  assert.equal(result.payload?.code, "CAPACITY_EXCEEDED");
  assert.equal(result.payload?.outcome, "not-started");
  assert.equal(result.payload?.correlationId, result.correlation);
  if (delay) {
    const seconds = Number(result.retryAfter);
    assert.ok(Number.isInteger(seconds) && seconds >= 1 && seconds <= (delay === "minute" ? 60 : 3600));
  } else {
    assert.equal(result.retryAfter, undefined);
  }
}

const billing = (where = "true") => db(`SELECT state||':'||billed_tokens||':'||billed_cost
    FROM public_session.quota_turns WHERE ${where} ORDER BY state,billed_tokens,billed_cost`);
const total = () => db("SELECT count(*) FROM public_session.quota_turns");
const forOwner = (visitor: Visitor) => `owner='${visitorHash(visitor.cookie)}'`;

async function triggerWithTicket(visitor: Visitor, ticket: string) {
  assert.match(ticket, idPattern);
  return new Promise<number>((done, fail) => {
    const req = request("https://127.0.0.1:19625/portfolio", {
      ...material("session-test-bff"), agent: false, method: "POST", signal: AbortSignal.timeout(4000),
      headers: {
        "Content-Type": "text/plain; charset=utf-8", "X-Correlation-ID": randomUUID(),
        "Session-Id": ticket, "X-Visitor-SHA256": visitorHash(visitor.cookie),
        "X-Test-Conversation": visitor.id, "X-Turn-Budget-Ms": "1500",
      },
    }, response => {
      response.resume();
      response.on("end", () => done(response.statusCode ?? 0));
      response.on("error", fail);
    });
    req.on("error", fail);
    req.end("replay-privado-fixture");
  });
}

async function matrix() {
  reset();
  let a = await open(first);
  await open(second, a.cookie);
  await open(first, a.cookie);
  refused(await call(second, { kind: "open" }, a.cookie));
  assert.equal((await ask(first, a, "a".repeat(4001))).status, 400);
  assert.equal(total(), "0");
  await ok(first, a, "a".repeat(4000));
  for (let turn = 1; turn < 24; turn++) {
    if (turn === 12) {
      const result = await call(second, { kind: "reset", conversationId: a.id }, a.cookie);
      assert.equal(result.status, 200);
      assert.ok(result.payload?.conversationId && idPattern.test(result.payload.conversationId));
      a = { ...a, id: result.payload.conversationId };
    }
    await ok(turn % 2 === 0 ? first : second, a);
  }
  refused(await ask(second, a));
  assert.equal(total(), "24");
  assert.equal(db(`SELECT turns FROM public_session.visitors WHERE ${forOwner(a)}`), "24");
  console.log("PASS três conversas, 24 turnos por sessão e limite de mensagem");

  await stableMinute();
  reset("starts_per_minute=1");
  await open(first);
  refused(await call(second, { kind: "open" }), "minute");
  db("UPDATE public_session.quota_rates SET minute=minute-1 WHERE scope='starts'");
  await open(second);
  reset("owner_per_minute=1");
  a = await open(first);
  const peer = await open(second, a.cookie);
  await ok(first, a);
  refused(await ask(second, peer), "minute");
  await stableMinute();
  reset("sends_per_minute=1");
  a = await open(first);
  let b = await open(second);
  await ok(second, b);
  refused(await ask(first, a), "minute");
  assert.equal(total(), "1");
  console.log("PASS taxas de abertura, sessão e envios globais, com Retry-After");

  reset("concurrent_turns=1");
  a = await open(first);
  b = await open(second);
  const inflight = ask(first, a, "fixture:hold");
  await until(() => billing() === "open:0:0");
  refused(await ask(second, a));
  refused(await ask(second, b));
  assert.equal((await inflight).status, 200);
  await ok(second, b);
  reset("global_tokens=272");
  a = await open(first);
  b = await open(second);
  const race = ask(first, a, "fixture:hold");
  await until(() => billing() === "open:0:0");
  refused(await ask(second, b), "hour");
  assert.equal((await race).status, 200);
  assert.equal(total(), "1");
  console.log("PASS concorrência local e global e reserva atômica entre JVMs");

  for (const [limit, global] of [["owner_tokens=300", false], ["owner_cost=120", false],
    ["global_tokens=300", true], ["global_cost=120", true]] as const) {
    reset(limit);
    a = await open(first);
    await ok(first, a);
    b = await open(second, global ? undefined : a.cookie);
    refused(await ask(second, b), global ? "hour" : undefined);
    assert.equal(total(), "1");
    assert.equal(billing(), "settled:92:34");
  }
  console.log("PASS orçamentos independentes de tokens e custo, inclusive com nova sessão");

  reset();
  a = await open(first);
  const browserTurn = randomUUID();
  assert.equal((await send(first, a.cookie, a.id, "fixture:duplicate-receipt", undefined, browserTurn)).status, 200);
  const repeated = await send(second, a.cookie, a.id, "fixture:duplicate-receipt", undefined, browserTurn);
  assert.equal(repeated.status, 409);
  assert.equal(repeated.payload?.outcome, "not-started");
  const ticket = db("SELECT ticket FROM public_session.quota_turns");
  assert.equal(billing(), "settled:92:34");
  assert.equal(await triggerWithTicket(a, ticket), 409);
  assert.equal(total(), "1");
  await ok(second, a, "fixture:retry");
  assert.equal(billing(), "settled:92:34\nsettled:140:52");
  assert.equal(db("SELECT count(*) FROM public_session.quota_steps"), "11");
  assert.equal(db("SELECT count(*) FROM public_session.quota_steps WHERE slot='MODEL_RETRY'"), "1");
  console.log("PASS consumo efetivo, recibo idempotente, replay negado e retry contabilizado");

  reset("concurrent_turns=1");
  a = await open(first);
  b = await open(second);
  const abort = new AbortController();
  const canceled = assert.rejects(send(first, a.cookie, a.id, "fixture:cancel", { signal: abort.signal }));
  await until(() => db("SELECT count(*) FROM public_session.quota_steps WHERE slot='MODEL' AND tokens IS NULL") === "1");
  abort.abort();
  await canceled;
  refused(await ask(second, b));
  await until(() => billing() !== "open:0:0");
  assert.ok(["settled:78:28", "forfeited:272:102"].includes(billing()));
  reset();
  a = await open(second);
  const timeout = await ask(second, a, "fixture:late");
  assert.equal(timeout.status, 504);
  assert.equal(timeout.payload?.outcome, "unknown");
  await until(() => billing() !== "open:0:0");
  assert.ok(["settled:78:28", "forfeited:272:102"].includes(billing()));
  console.log("PASS prazo cumulativo e cancelamento conservam a reserva até encerrar ou reconciliar");

  reset();
  a = await open(first);
  db("REVOKE INSERT ON public_session.quota_turns FROM session_test_app");
  try {
    assert.equal((await ask(second, a)).status, 503);
    assert.equal(total(), "0");
    assert.equal(db(`SELECT turns FROM public_session.visitors WHERE ${forOwner(a)}`), "0");
  } finally {
    db("GRANT INSERT ON public_session.quota_turns TO session_test_app");
  }
  a = await open(second);
  db("REVOKE UPDATE(tokens,cost) ON public_session.quota_steps FROM session_test_app");
  try {
    assert.equal((await ask(first, a)).status, 503);
    assert.equal(db("SELECT count(*) FROM public_session.quota_steps WHERE tokens IS NULL"), "1");
  } finally {
    db("GRANT UPDATE(tokens,cost) ON public_session.quota_steps TO session_test_app");
  }
  await until(() => billing() === "forfeited:272:102");
  a = await open(second);
  pauseDb();
  try {
    const unavailable = await ask(first, a);
    assert.ok([503, 504].includes(unavailable.status));
    assert.ok(!unavailable.payload?.text);
  } finally {
    unpause();
  }
  assert.equal(total(), "1");
  a = await open(second);
  await ok(second, a);
  assert.equal(total(), "2");
  console.log("PASS falhas de reserva e recibo, indisponibilidade e recuperação fechada do armazenamento");
}

async function beforeRestart() {
  reset("global_tokens=400");
  const a = await open(first);
  const crashing = ask(first, a, "fixture:restart");
  await until(() => db("SELECT count(*) FROM public_session.quota_steps WHERE slot='MODEL' AND tokens IS NULL") === "1");
  const interrupted = db("SELECT ticket FROM public_session.quota_turns WHERE state='open'");
  assert.match(interrupted, idPattern);
  // Private synthetic cookie. The lab supervisor restarts the identified JVM after this checkpoint.
  writeFileSync(marker, JSON.stringify({ visitor: a, ticket: interrupted }), { flag: "wx" });
  assert.ok([503, 504].includes((await crashing).status));
}

async function resume() {
  const { visitor, ticket } = JSON.parse(readFileSync(marker, "utf8")) as { visitor: Visitor; ticket: string };
  assert.match(ticket, idPattern);
  await until(() => billing(`ticket='${ticket}'`) === "forfeited:272:102");
  assert.deepEqual(db(`SELECT count(*),count(tokens) FROM public_session.quota_steps WHERE ticket='${ticket}'`).split("|"), ["4", "3"]);
  const replacement = await open(first, visitor.cookie);
  refused(await ask(first, replacement), "hour");
  assert.equal(total(), "1");
  db("UPDATE public_session.quota_policy SET global_tokens=50000");
  assert.equal(await triggerWithTicket(replacement, ticket), 409);
  await ok(first, replacement);
  assert.equal(total(), "2");
  assert.equal(billing(), "forfeited:272:102\nsettled:92:34");
  console.log("PASS reinício preserva consumo global, liquida abandono uma vez e recusa replay");
}

if (process.argv[2] === "quotas") await matrix();
else if (process.argv[2] === "crash") await beforeRestart();
else if (process.argv[2] === "resume") await resume();
else throw new Error("TEST quota mode required");
