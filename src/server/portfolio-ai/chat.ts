import "server-only";
import { randomUUID } from "node:crypto";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse } from "../http/payload.ts";
import { readQuestion } from "./message.ts";

export interface ConversationPolicy {
  readonly lifetimeMs: number;
  readonly idleMs: number;
  readonly maxConversations: number;
  readonly maxPerOwner: number;
  readonly maxConcurrent: number;
  readonly maxTurns: number;
}

interface Conversation {
  readonly owner: string;
  readonly sessionId: string;
  readonly expiresAt: number;
  readonly lifetime: AbortController;
  lastUsed: number;
  turns: number;
  pending: boolean;
}

/** Instância local para TEST. O chamador futuro fornece a identidade validada no servidor. */
export function createPortfolioChat(
  config: ServerConfig,
  policy: ConversationPolicy,
  { transport = requestUpstream, now = () => performance.now() }: { transport?: typeof requestUpstream; now?: () => number } = {},
) {
  const limits = Object.freeze({ ...policy });
  const values = [limits.lifetimeMs, limits.idleMs, limits.maxConversations,
    limits.maxPerOwner, limits.maxConcurrent, limits.maxTurns];
  if (!isServerConfig(config) || !values.every(value => Number.isSafeInteger(value) && value > 0) || limits.idleMs > limits.lifetimeMs) {
    throw new BffFault("CONFIGURATION_INVALID");
  }
  const conversations = new Map<string, Conversation>();
  let inFlight = 0;

  function expired(conversation: Conversation, time: number) {
    return time >= conversation.expiresAt || (!conversation.pending && time - conversation.lastUsed >= limits.idleMs);
  }

  function retire(id: string, conversation: Conversation) {
    conversations.delete(id);
    conversation.lifetime.abort();
  }

  function get(owner: string, id: string): Conversation {
    const conversation = conversations.get(id);
    if (!conversation || conversation.owner !== owner) throw new BffFault("CONVERSATION_UNAVAILABLE");
    if (expired(conversation, now())) {
      retire(id, conversation);
      throw new BffFault("CONVERSATION_UNAVAILABLE");
    }
    return conversation;
  }

  return {
    open(owner: string): string {
      if (typeof owner !== "string" || !owner.trim() || owner.length > 256) throw new BffFault("CONVERSATION_UNAVAILABLE");
      const time = now();
      let owned = 0;
      for (const [id, conversation] of conversations) {
        if (expired(conversation, time)) retire(id, conversation);
        else if (conversation.owner === owner) owned++;
      }
      if (conversations.size >= limits.maxConversations || owned >= limits.maxPerOwner) throw new BffFault("CAPACITY_EXCEEDED");
      const id = randomUUID();
      conversations.set(id, { owner, sessionId: randomUUID(), expiresAt: time + limits.lifetimeMs,
        lastUsed: time, lifetime: new AbortController(), turns: 0, pending: false });
      return id;
    },
    close(owner: string, id: string) {
      retire(id, get(owner, id));
    },
    async send(owner: string, id: string, input: unknown, context: RequestContext, signal?: AbortSignal) {
      const question = readQuestion(input);
      const conversation = get(owner, id);
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      if (conversation.pending || inFlight >= limits.maxConcurrent || conversation.turns >= limits.maxTurns) {
        throw new BffFault("CAPACITY_EXCEEDED");
      }
      const remaining = conversation.expiresAt - now();
      if (remaining <= 0) {
        retire(id, conversation);
        throw new BffFault("CONVERSATION_UNAVAILABLE");
      }
      const deadline = AbortSignal.timeout(Math.min(config.deadlines.chat, Math.ceil(remaining)));
      const combined = AbortSignal.any([conversation.lifetime.signal, deadline, ...(signal ? [signal] : [])]);
      conversation.pending = true;
      conversation.turns++;
      inFlight++;
      try {
        const response = await transport(config, { operation: "assistant.message", question, sessionId: conversation.sessionId }, context, combined);
        if (combined.aborted || expired(conversation, now())) throw new BffFault("REQUEST_CANCELLED", "unknown");
        if (response.status !== 200 || response.contentType !== "text/plain" || !response.body.trim()) return invalidResponse();
        conversation.lastUsed = now();
        return Object.freeze({ text: response.body });
      } catch (error) {
        const fault = deadline.aborted && combined.reason === deadline.reason ? new BffFault("UPSTREAM_TIMEOUT", "unknown") :
          error instanceof BffFault ? error : new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
        if (fault.outcome === "unknown") retire(id, conversation);
        else conversation.turns--;
        throw fault;
      } finally {
        conversation.pending = false;
        inFlight--;
      }
    },
  };
}
