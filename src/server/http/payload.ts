import "server-only";
import { BffFault } from "./errors.ts";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function invalidResponse(): never {
  throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
}

export function parseJson(text: string): unknown {
  try { return JSON.parse(text) as unknown; }
  catch { return invalidResponse(); }
}
