import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { request as httpsRequest, type RequestOptions } from "node:https";
import { Readable } from "node:stream";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext, isCorrelationId } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { isRecord } from "../../src/server/http/payload.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import { readQuestion } from "../../src/server/portfolio-ai/message.ts";
import { readChatTrialBody } from "./portfolio-ai-chat.ts";

export const anonymousTestCookie = "__Host-portfolio-ai-test";
const cookieAttributes = "Path=/; Secure; HttpOnly; SameSite=Strict";
const budgetMs = 3000;
const responseStatuses = {
  REQUEST_INVALID: 400, ACCESS_DENIED: 403, CONVERSATION_UNAVAILABLE: 404, REQUEST_CANCELLED: 408,
  CAPACITY_EXCEEDED: 429, UPSTREAM_RESPONSE_INVALID: 502, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_TIMEOUT: 504,
} as const;

type Credentials = Pick<RequestOptions, "ca" | "cert" | "key">;

// Bind a browser's idempotency key to the authenticated visitor and conversation.
function turnTicket(owner: string, conversation: string, turn: string) {
  const bytes = createHash("sha256").update(`i10-test-turn:${owner}:${conversation}:${turn}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function browserToken(request: Request) {
  const values = (request.headers.get("Cookie") ?? "").split(";").map(part => part.trim())
    .filter(part => part.startsWith(anonymousTestCookie + "="));
  if (!values.length) return undefined;
  const value = values[0].slice(anonymousTestCookie.length + 1);
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new BffFault("ACCESS_DENIED");
  return value;
}

function deny(status: number): never {
  if (status === 400 || status === 413) throw new BffFault("REQUEST_INVALID");
  if (status === 403) throw new BffFault("ACCESS_DENIED");
  if (status === 404) throw new BffFault("CONVERSATION_UNAVAILABLE");
  if (status === 408) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
  if (status === 409) throw new BffFault("CONVERSATION_UNAVAILABLE", "unknown");
  if (status === 429) throw new BffFault("CAPACITY_EXCEEDED");
  throw new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
}

/** Mounted only by the disposable second-stage test harness. */
export function createAnonymousChatTest(origin: string, javaPort: number, credentials: Credentials) {
  if (!/^https:\/\/127\.0\.0\.1:1962[12]$/.test(origin) || ![19624, 19625].includes(javaPort) ||
      !credentials.ca || !credentials.cert || !credentials.key) throw new Error("TEST transport required");
  const base = `https://127.0.0.1:${javaPort}`;
  const config = readServerConfig({
    BFF_ENV: "test", MCP_SERVER_URL: "https://127.0.0.1:1/mcp",
    KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:2", PORTFOLIO_AI_BASE_URL: base,
    BFF_CHAT_TIMEOUT_MS: String(budgetMs),
  });

  function upstream(path: "/sessions" | "/portfolio", headers: Headers, body: string, signal: AbortSignal) {
    return new Promise<Response>((resolve, reject) => {
      const req = httpsRequest(base + path, {
        method: "POST", ...credentials, agent: false, rejectUnauthorized: true, signal,
        headers: { ...Object.fromEntries(headers), "Content-Length": Buffer.byteLength(body) },
      }, incoming => {
        const status = incoming.statusCode ?? 502;
        const metadata = new Headers();
        if (incoming.headers["content-type"]) metadata.set("Content-Type", incoming.headers["content-type"]);
        if (incoming.headers["content-length"]) metadata.set("Content-Length", incoming.headers["content-length"]);
        if (typeof incoming.headers["x-correlation-id"] === "string") {
          metadata.set("X-Correlation-ID", incoming.headers["x-correlation-id"]);
        }
        if (typeof incoming.headers["retry-after"] === "string") metadata.set("Retry-After", incoming.headers["retry-after"]);
        if (incoming.headers["x-test-replayed-turn"] === "1") metadata.set("X-Test-Replayed-Turn", "1");
        if (status === 204) incoming.resume();
        resolve(new Response(status === 204 ? null : Readable.toWeb(incoming) as ReadableStream<Uint8Array>,
          { status, headers: metadata }));
      });
      req.on("error", reject);
      req.end(body);
    });
  }

  return async function handle(request: Request): Promise<Response> {
    const started = performance.now();
    const deadline = AbortSignal.timeout(budgetMs);
    const signal = AbortSignal.any([request.signal, deadline]);
    const context = createRequestContext();
    const headers = new Headers({ "Cache-Control": "private, no-store", "X-Correlation-ID": context.correlationId });
    let owner: string | undefined;
    let dispatchedId: string | undefined;
    let retryAfter: string | undefined;
    let replay = false;
    const captureRetry = (response: Response) => {
      const value = response.headers.get("Retry-After");
      if (response.status === 429 && response.headers.get("X-Correlation-ID") === context.correlationId &&
          value && /^[1-9]\d{0,3}$/.test(value) && Number(value) <= 3600) retryAfter = value;
    };
    const checkTime = () => {
      if (deadline.aborted || performance.now() - started >= budgetMs) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
      if (request.signal.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
    };
    async function control(command: object, controlSignal = signal) {
      if (!owner) throw new BffFault("CONVERSATION_UNAVAILABLE");
      const response = await upstream("/sessions", new Headers({
        "Content-Type": "application/json", "X-Correlation-ID": context.correlationId, "X-Visitor-SHA256": owner,
      }), JSON.stringify(command), controlSignal);
      captureRetry(response);
      if (response.status !== 200 && response.status !== 204) {
        void response.body?.cancel().catch(() => {});
        deny(response.status);
      }
      if (response.headers.get("X-Correlation-ID") !== context.correlationId) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
      return response;
    }

    try {
      const url = new URL(request.url);
      if (request.method !== "POST" || url.pathname !== "/api/chat-session-trial" || url.search ||
          request.headers.get("Origin") !== origin ||
          (request.headers.has("Sec-Fetch-Site") && request.headers.get("Sec-Fetch-Site") !== "same-origin")) {
        throw new BffFault("ACCESS_DENIED");
      }
      const body = await readChatTrialBody(request, signal);
      checkTime();
      const supplied = browserToken(request);
      const size = Object.keys(body).length;
      const opening = body.kind === "open" && size === 1;
      if (!supplied && !opening) throw new BffFault("CONVERSATION_UNAVAILABLE");
      const token = supplied ?? randomBytes(32).toString("base64url");
      owner = createHash("sha256").update(token).digest("hex");
      if (opening || (body.kind === "reset" && size === 2 && isCorrelationId(body.conversationId))) {
        try {
          const response = await control(opening ? { kind: supplied ? "open" : "start" } :
            { kind: "reset", conversationId: body.conversationId });
          if (response.status !== 200) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
          const result = await readControlJson(response);
          if (!isRecord(result) || Object.keys(result).length !== 1 || !isCorrelationId(result.conversationId)) {
            throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
          }
          checkTime();
          if (!supplied) headers.append("Set-Cookie", `${anonymousTestCookie}=${token}; ${cookieAttributes}; Max-Age=7200`);
          return Response.json({ conversationId: result.conversationId }, { headers });
        } catch (error) {
          if (opening && supplied && error instanceof BffFault && error.code === "CONVERSATION_UNAVAILABLE") {
            headers.append("Set-Cookie", `${anonymousTestCookie}=; ${cookieAttributes}; Max-Age=0`);
          }
          throw error;
        }
      }
      if (body.kind === "revoke" && size === 1) {
        if ((await control({ kind: "revoke" })).status !== 204) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
        checkTime();
        headers.append("Set-Cookie", `${anonymousTestCookie}=; ${cookieAttributes}; Max-Age=0`);
        return new Response(null, { status: 204, headers });
      }
      if (!isCorrelationId(body.conversationId)) throw new BffFault("REQUEST_INVALID");
      const conversationId = body.conversationId;
      if (body.kind === "close" && size === 2) {
        if ((await control({ kind: "close", conversationId })).status !== 204) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
        checkTime();
        return new Response(null, { status: 204, headers });
      }
      if (body.kind !== "send" || size !== 4 || !isCorrelationId(body.turnId)) throw new BffFault("REQUEST_INVALID");
      const question = readQuestion(body.question);
      const receipt = turnTicket(owner, conversationId, body.turnId);
      const response = await executeHttpRequest(config, { operation: "assistant.message", question, sessionId: receipt },
        context, async (url, init) => {
          if (url !== base + "/portfolio" || init.method !== "POST" || !init.signal) {
            throw new BffFault("CONFIGURATION_INVALID");
          }
          checkTime();
          dispatchedId = conversationId;
          const peer = new Headers(init.headers);
          peer.set("X-Visitor-SHA256", owner!);
          peer.set("X-Test-Conversation", conversationId);
          peer.set("X-Turn-Budget-Ms", String(Math.max(1, Math.floor(budgetMs - (performance.now() - started)))));
          const result = await upstream("/portfolio", peer, question, init.signal);
          captureRetry(result);
          replay = result.status === 409 && result.headers.get("X-Test-Replayed-Turn") === "1" &&
            result.headers.get("X-Correlation-ID") === context.correlationId;
          return result;
        }, signal);
      if (response.status !== 200 || response.contentType !== "text/plain" || !response.body.trim() ||
          response.upstreamCorrelationId !== context.correlationId) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
      try {
        if ((await control({ kind: "check", conversationId, receipt })).status !== 204) {
          throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
        }
      } catch (error) {
        if (error instanceof BffFault) throw new BffFault(error.code, "unknown");
        throw error;
      }
      checkTime();
      return Response.json({ text: response.body, correlationId: context.correlationId }, { headers });
    } catch (error) {
      let failure: unknown = error;
      if (deadline.aborted) failure = new BffFault("UPSTREAM_TIMEOUT", dispatchedId ? "unknown" : "not-started");
      else if (request.signal.aborted) failure = new BffFault("REQUEST_CANCELLED", dispatchedId ? "unknown" : "not-started");
      else if (error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus) {
        if (replay) failure = new BffFault("CONVERSATION_UNAVAILABLE");
        else try { deny(error.upstreamStatus); } catch (mapped) { failure = mapped; }
      } else if (!(error instanceof BffFault)) {
        failure = new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
      }
      const result = toSafeBffError(failure, context);
      if (result.code === "CAPACITY_EXCEEDED" && retryAfter) headers.set("Retry-After", retryAfter);
      if (dispatchedId && result.outcome === "unknown") {
        // A separate, bounded cleanup attempt. The Java lease and sweeper cover unconfirmed cleanup.
        void control({ kind: "close", conversationId: dispatchedId }, AbortSignal.timeout(600)).catch(() => {});
      }
      const status = replay && result.outcome === "not-started" && result.code === "CONVERSATION_UNAVAILABLE" ? 409 :
        Object.hasOwn(responseStatuses, result.code) ? responseStatuses[result.code as keyof typeof responseStatuses] : 500;
      return Response.json(result, { headers, status });
    }
  };
}

async function readControlJson(response: Response) {
  const length = response.headers.get("Content-Length");
  if (!length || !/^[0-9]{1,3}$/.test(length) || Number(length) > 256 ||
      response.headers.get("Content-Type") !== "application/json") {
    void response.body?.cancel().catch(() => {});
    throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
  }
  try { return await response.json() as unknown; }
  catch { throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown"); }
}
