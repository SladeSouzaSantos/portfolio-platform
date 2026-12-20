import type { SafeBffError } from "./errors.ts";

export const maxQuestionLength = 4_000;
const javaBlank = /^[\u0009-\u000d\u001c-\u0020\u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000]*$/u;

export function questionIssue(value: unknown) {
  if (typeof value !== "string") return "invalid";
  if (value.length > maxQuestionLength) return "too-long";
  if (javaBlank.test(value)) return "empty";
  if (/[\uD800-\uDFFF]/u.test(value)) return "invalid";
}

export type ChatReply = { text: string; correlationId: string } | SafeBffError;
export type ChatOpen = { conversationId: string } | SafeBffError;

export interface ChatTransport {
  open: (signal: AbortSignal) => Promise<ChatOpen>;
  send: (conversationId: string, question: string, signal: AbortSignal) => Promise<ChatReply>;
  close: (conversationId: string) => Promise<void>;
}
