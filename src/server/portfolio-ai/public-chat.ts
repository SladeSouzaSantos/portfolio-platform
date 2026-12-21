import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { request as httpsRequest, type RequestOptions } from "node:https";
import { join } from "node:path";
import { Readable } from "node:stream";
import { isPublicChatTestEnabled, readServerConfig } from "../config/environment.ts";
import { createRequestContext, isCorrelationId } from "../http/context.ts";
import { BffFault, toSafeBffError } from "../http/errors.ts";
import { isRecord } from "../http/payload.ts";
import { executeHttpRequest } from "../http/transport.ts";
import { anonymousTurnReceipt, protectedCookieAttributes, readOpaqueVisitor } from "./anonymous-cookie.ts";
import { readChatObject } from "./chat-body.ts";
import { readQuestion } from "./message.ts";

const cookie = "__Host-portfolio-chat";
const route = "/api/portfolio-ai/chat";
const statuses = {
  REQUEST_INVALID: 400, ACCESS_DENIED: 403, CONVERSATION_UNAVAILABLE: 404,
  REQUEST_CANCELLED: 408, CAPACITY_EXCEEDED: 429,
  UPSTREAM_RESPONSE_INVALID: 502, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_TIMEOUT: 504,
} as const;
type Credentials = Pick<RequestOptions, "ca" | "cert" | "key">;

function mtls(credentials: Credentials, url: string, init: RequestInit): Promise<Response> {
  return new Promise((resolve, reject) => {
    const body = String(init.body);
    const upstream = httpsRequest(url, {
      ...credentials, method: "POST", rejectUnauthorized: true, agent: false,
      signal: init.signal ?? undefined,
      headers: { ...Object.fromEntries(new Headers(init.headers)), "Content-Length": Buffer.byteLength(body) },
    }, incoming => {
      const headers = new Headers();
      for (const key of ["content-type", "content-length", "x-correlation-id", "retry-after"]) {
        const value = incoming.headers[key];
        if (typeof value === "string") headers.set(key, value);
      }
      const status = incoming.statusCode ?? 502;
      if (status === 204) incoming.resume();
      resolve(new Response(status === 204 ? null : Readable.toWeb(incoming) as ReadableStream<Uint8Array>, { status, headers }));
    });
    upstream.once("error", reject);
    upstream.end(body);
  });
}

function javaFault(status: number): BffFault {
  if (status === 422) return new BffFault("REQUEST_INVALID", "unknown");
  if (status === 400 || status === 413) return new BffFault("REQUEST_INVALID");
  if (status === 401 || status === 403) return new BffFault("ACCESS_DENIED");
  if (status === 404 || status === 409) return new BffFault("CONVERSATION_UNAVAILABLE");
  if (status === 408) return new BffFault("UPSTREAM_TIMEOUT", "unknown");
  if (status === 429) return new BffFault("CAPACITY_EXCEEDED");
  if (status === 502) return new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
  return new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
}

export async function publicChat(request: Request): Promise<Response> {
  const context = createRequestContext();
  const headers = new Headers({ "Cache-Control": "private, no-store", "X-Correlation-ID": context.correlationId });
  const env = process.env;
  if (!isPublicChatTestEnabled(env)) {
    return Response.json(toSafeBffError(new BffFault("CONVERSATION_UNAVAILABLE"), context), { status: 404, headers });
  }
  const started = performance.now();
  let sent: { conversationId: string; receipt: string } | undefined;
  let cancel: (() => void) | undefined;
  let deadline: AbortSignal | undefined;
  let retryAfter: string | undefined;
  let javaStatus: number | undefined;
  try {
    const origin = env.BFF_PUBLIC_CHAT_TEST_ORIGIN;
    const url = new URL(request.url);
    if (!origin || !/^https:\/\/127\.0\.0\.1:[1-9]\d{3,4}$/.test(origin) ||
        request.method !== "POST" || url.pathname !== route || url.search ||
        request.headers.get("Origin") !== origin ||
        (request.headers.has("Sec-Fetch-Site") && request.headers.get("Sec-Fetch-Site") !== "same-origin")) {
      throw new BffFault("ACCESS_DENIED");
    }
    const config = readServerConfig(env);
    const directory = env.BFF_PUBLIC_CHAT_TEST_TLS_DIRECTORY;
    if (!directory || config.deadlines.chat > 120_000) throw new BffFault("CONFIGURATION_INVALID");
    deadline = AbortSignal.timeout(config.deadlines.chat);
    const signal = AbortSignal.any([request.signal, deadline]);
    const body = await readChatObject(request, signal);
    const length = Object.keys(body).length;
    const supplied = readOpaqueVisitor(request, cookie);
    const opening = body.kind === "open" && length === 1;
    if (!supplied && !opening) throw new BffFault("CONVERSATION_UNAVAILABLE");
    const token = supplied ?? randomBytes(32).toString("base64url");
    const owner = createHash("sha256").update(token).digest("hex");
    const [ca, cert, key] = await Promise.all(["ca.crt", "public-chat-bff.crt", "public-chat-bff.key"]
      .map(name => readFile(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ directory, name))));

    const call = async (command: Record<string, unknown>, callerSignal = signal) => {
      try {
        const result = await executeHttpRequest(config, { operation: "assistant.public", owner, command }, context,
          async (destination, init) => {
            const result = await mtls({ ca, cert, key }, destination, init);
            const retry = result.headers.get("Retry-After");
            if (result.status === 429 && result.headers.get("X-Correlation-ID") === context.correlationId &&
                retry && /^[1-9]\d{0,3}$/.test(retry) && Number(retry) <= 3600) retryAfter = retry;
            return result;
          }, callerSignal);
        if (result.upstreamCorrelationId !== context.correlationId) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
        return result;
      } catch (error) {
        if (error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" &&
            error.upstreamCorrelationId === context.correlationId && error.upstreamStatus) {
          javaStatus = error.upstreamStatus;
          throw javaFault(javaStatus);
        }
        throw error;
      }
    };

    if (opening || (body.kind === "reset" && length === 2 && isCorrelationId(body.conversationId))) {
      const command = opening ? { kind: supplied ? "open" : "start" } :
        { kind: "reset", conversationId: body.conversationId };
      const result = decode(await call(command), "conversationId");
      if (!isCorrelationId(result)) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
      if (!supplied) headers.set("Set-Cookie", `${cookie}=${token}; ${protectedCookieAttributes}; Max-Age=7200`);
      return Response.json({ conversationId: result }, { headers });
    }
    if (body.kind === "revoke" && length === 1) {
      requireNoContent(await call({ kind: "revoke" }));
      headers.set("Set-Cookie", `${cookie}=; ${protectedCookieAttributes}; Max-Age=0`);
      return new Response(null, { status: 204, headers });
    }
    if (!isCorrelationId(body.conversationId)) throw new BffFault("REQUEST_INVALID");
    const conversationId = body.conversationId;
    if (body.kind === "close" && length === 2) {
      requireNoContent(await call({ kind: "close", conversationId }));
      return new Response(null, { status: 204, headers });
    }
    if (body.kind !== "send" || length !== 4 || !isCorrelationId(body.turnId)) throw new BffFault("REQUEST_INVALID");
    const question = readQuestion(body.question);
    const receipt = anonymousTurnReceipt("portfolio-public-turn", owner, conversationId, body.turnId);
    const budgetMs = Math.floor(config.deadlines.chat - (performance.now() - started));
    if (signal.aborted || budgetMs < 1) throw new BffFault("UPSTREAM_TIMEOUT");
    const pending = { conversationId, receipt };
    sent = pending;
    cancel = () => { void call({ kind: "cancel", ...pending }, AbortSignal.timeout(600)).catch(() => {}); };
    requireNoContent(await call({ kind: "send", ...pending, question, budgetMs }));
    const text = decode(await call({ kind: "deliver", ...pending }), "text");
    if (typeof text !== "string" || !text.trim() || text.length > 2048)
      throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
    if (signal.aborted || performance.now() - started >= config.deadlines.chat) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
    return Response.json({ text, correlationId: context.correlationId }, { headers });
  } catch (error) {
    let failure = error instanceof BffFault ? error : new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
    if (request.signal.aborted) failure = new BffFault("REQUEST_CANCELLED", sent ? "unknown" : "not-started");
    else if (deadline?.aborted) failure = new BffFault("UPSTREAM_TIMEOUT", sent ? "unknown" : "not-started");
    if (sent && failure.outcome === "unknown") cancel?.();
    const result = toSafeBffError(failure, context);
    if (result.code === "CAPACITY_EXCEEDED" && retryAfter) headers.set("Retry-After", retryAfter);
    if (javaStatus === 404 && !sent) headers.set("Set-Cookie", `${cookie}=; ${protectedCookieAttributes}; Max-Age=0`);
    const status = javaStatus === 409 && result.code === "CONVERSATION_UNAVAILABLE" ? 409 :
      Object.hasOwn(statuses, result.code) ? statuses[result.code as keyof typeof statuses] : 500;
    return Response.json(result, { status, headers });
  }
}

function requireNoContent(result: { status: number }) {
  if (result.status !== 204) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
}

function decode(result: { status: number; body: string }, key: string): unknown {
  try {
    const value: unknown = JSON.parse(result.body);
    if (result.status === 200 && isRecord(value) && Object.keys(value).length === 1 && Object.hasOwn(value, key))
      return value[key];
  } catch { /* Normalize invalid upstream responses. */ }
  throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
}
