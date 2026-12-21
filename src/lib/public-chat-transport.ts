import { isBffErrorCode, type SafeBffError } from "../contracts/bff/errors.ts";
import type { ChatOpen, ChatReply, ChatTransport } from "../contracts/bff/portfolio-ai-chat.ts";

const endpoint = "/api/portfolio-ai/chat";
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function isId(value: unknown): value is string {
  return typeof value === "string" && uuidV4.test(value);
}

function post(command: Record<string, string>, signal: AbortSignal, keepalive = false) {
  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify(command),
    signal,
    keepalive,
  });
}

async function responseObject(response: Response): Promise<Record<string, unknown>> {
  if (response.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") throw new Error();
  const value: unknown = await response.json();
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
  return value as Record<string, unknown>;
}

function errorResult(value: Record<string, unknown>): SafeBffError {
  const { code, correlationId, outcome } = value;
  if (Object.keys(value).length !== 3 || !isId(correlationId) ||
      (outcome !== "unknown" && outcome !== "not-started")) throw new Error();
  if (!isBffErrorCode(code)) return { code: "INTERNAL_ERROR", correlationId, outcome: "unknown" };
  return { code, correlationId, outcome };
}

export const publicChatTransport: ChatTransport = {
  async open(signal): Promise<ChatOpen> {
    const response = await post({ kind: "open" }, signal);
    const value = await responseObject(response);
    if (!response.ok) return errorResult(value);
    if (response.status !== 200 || Object.keys(value).length !== 1 || !isId(value.conversationId)) throw new Error();
    return { conversationId: value.conversationId };
  },
  async send(conversationId, question, signal): Promise<ChatReply> {
    if (!isId(conversationId)) throw new Error();
    const response = await post({ kind: "send", conversationId, turnId: crypto.randomUUID(), question }, signal);
    const value = await responseObject(response);
    if (!response.ok) return errorResult(value);
    if (response.status !== 200 || Object.keys(value).length !== 2 ||
        !isId(value.correlationId) || typeof value.text !== "string" || !value.text.trim() || value.text.length > 2048) throw new Error();
    return { text: value.text, correlationId: value.correlationId };
  },
  async close(conversationId) {
    if (!isId(conversationId)) throw new Error();
    const response = await post({ kind: "close", conversationId }, AbortSignal.timeout(2_000), true);
    // A retired handle may already be absent after expiry, withdrawal or cancellation.
    if (response.status !== 204 && response.status !== 404) throw new Error();
  },
};
