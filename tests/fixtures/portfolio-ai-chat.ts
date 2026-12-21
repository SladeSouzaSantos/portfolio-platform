import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext, isCorrelationId } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { isRecord } from "../../src/server/http/payload.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import { createPortfolioChat } from "../../src/server/portfolio-ai/chat.ts";

const COOKIE = "portfolio-ai-trial";
const ownerLifetime = 10 * 60_000;
const maxBytes = 32_768;
const statuses = {
  REQUEST_INVALID: 400, ACCESS_DENIED: 403, CONVERSATION_UNAVAILABLE: 404, REQUEST_CANCELLED: 408,
  CAPACITY_EXCEEDED: 429, UPSTREAM_RESPONSE_INVALID: 502, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_TIMEOUT: 504,
} as const;

export async function readChatTrialBody(request: Request, signal?: AbortSignal) {
  if (request.headers.get("content-type") !== "application/json" || !request.body) throw new BffFault("REQUEST_INVALID");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  let data = "";
  let bytes = 0;
  try {
    for (;;) {
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      const chunk = await reader.read();
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) throw new BffFault("REQUEST_INVALID");
      data += decoder.decode(chunk.value, { stream: true });
    }
    const payload: unknown = JSON.parse(data + decoder.decode());
    if (!isRecord(payload)) throw new BffFault("REQUEST_INVALID");
    return payload;
  } catch (error) {
    if (error instanceof BffFault) throw error;
    throw new BffFault("REQUEST_INVALID");
  } finally {
    signal?.removeEventListener("abort", abort);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/** TEST only. It owns anonymous sessions locally and never calls the Java service. */
export function createChatFixture(origin: string, options: {
  now?: () => number;
  onTransport?: (headers: Headers) => void;
} = {}) {
  if (!/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(origin)) throw new Error("Invalid fixture origin");
  const now = options.now ?? Date.now;
  const owners = new Map<string, number>();
  const config = readServerConfig({
    BFF_ENV: "test", MCP_SERVER_URL: "https://127.0.0.1:1/mcp",
    KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:2", PORTFOLIO_AI_BASE_URL: "https://127.0.0.1:3",
    BFF_CHAT_TIMEOUT_MS: "300",
  });
  const chat = createPortfolioChat(config, {
    lifetimeMs: ownerLifetime, idleMs: 120_000,
    maxConversations: 64, maxPerOwner: 8, maxConcurrent: 4, maxTurns: 12,
  }, {
    now,
    transport: (cfg, operation, context, signal) => executeHttpRequest(cfg, operation, context, async (url, init) => {
      if (url !== "https://127.0.0.1:3/portfolio" || init.method !== "POST") throw new Error("Unexpected fixture destination");
      options.onTransport?.(new Headers(init.headers));
      const question = String(init.body);
      if (question === "fixture:unavailable") throw new Error("Synthetic upstream unavailable");
      if (question === "fixture:invalid") return Response.json({ fake: true });
      // Simulates a service that can still finish after the caller has stopped waiting.
      await delay(question === "fixture:late" ? 600 : 75);
      return new Response(`Resposta sintética\n${question}`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }, signal),
  });

  return async function handle(request: Request) {
    const context = createRequestContext();
    const headers = new Headers({ "Cache-Control": "private, no-store", "X-Correlation-ID": context.correlationId });
    try {
      const url = new URL(request.url);
      if (request.method !== "POST" || url.pathname !== "/api/chat-trial" || url.search || request.headers.get("Origin") !== origin ||
          request.headers.get("Sec-Fetch-Site") === "cross-site") throw new BffFault("ACCESS_DENIED");
      const body = await readChatTrialBody(request);
      const matches = (request.headers.get("Cookie") ?? "").split(";")
        .map(value => value.trim()).filter(value => value.startsWith(COOKIE + "="));
      const candidate = matches.length === 1 ? matches[0].slice(COOKIE.length + 1) : undefined;
      const time = now();
      for (const [key, until] of owners) if (until <= time) owners.delete(key);
      let owner = isCorrelationId(candidate) && owners.has(candidate) ? candidate : undefined;
      if (body.kind === "open" && Object.keys(body).length === 1) {
        const fresh = owner === undefined;
        if (fresh && owners.size >= 64) throw new BffFault("CAPACITY_EXCEEDED");
        owner ??= randomUUID();
        const conversationId = chat.open(owner);
        if (fresh) {
          owners.set(owner, time + ownerLifetime);
          // Loopback HTTP fixture only. Real sessions require HTTPS and a Secure cookie.
          headers.append("Set-Cookie", `${COOKIE}=${owner}; HttpOnly; SameSite=Strict; Path=/; Max-Age=600`);
        }
        return Response.json({ conversationId }, { headers });
      }
      if (!isCorrelationId(body.conversationId)) throw new BffFault("REQUEST_INVALID");
      if (!owner) throw new BffFault("CONVERSATION_UNAVAILABLE");
      if (body.kind === "close" && Object.keys(body).length === 2) {
        chat.close(owner, body.conversationId);
        return new Response(null, { status: 204, headers });
      }
      if (body.kind === "send" && Object.keys(body).length === 3) {
        const result = await chat.send(owner, body.conversationId, body.question, context, request.signal);
        if ((owners.get(owner) ?? 0) <= now()) {
          chat.close(owner, body.conversationId);
          throw new BffFault("CONVERSATION_UNAVAILABLE", "unknown");
        }
        return Response.json({ ...result, correlationId: context.correlationId }, { headers });
      }
      throw new BffFault("REQUEST_INVALID");
    } catch (error) {
      const body = toSafeBffError(error, context);
      const code = body.code;
      return Response.json(body, { headers, status: Object.hasOwn(statuses, code) ? statuses[code as keyof typeof statuses] : 500 });
    }
  };
}
