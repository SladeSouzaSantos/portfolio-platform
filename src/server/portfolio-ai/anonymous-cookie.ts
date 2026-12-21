import "server-only";
import { createHash } from "node:crypto";
import { BffFault } from "../http/errors.ts";

export const protectedCookieAttributes = "Path=/; Secure; HttpOnly; SameSite=Strict";

export function readOpaqueVisitor(request: Request, cookie: string) {
  const values = (request.headers.get("Cookie") ?? "").split(";").map(part => part.trim())
    .filter(part => part.startsWith(cookie + "="));
  if (!values.length) return undefined;
  const value = values[0].slice(cookie.length + 1);
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new BffFault("ACCESS_DENIED");
  return value;
}

export function anonymousTurnReceipt(namespace: string, owner: string, conversation: string, turn: string) {
  const bytes = createHash("sha256").update(`${namespace}:${owner}:${conversation}:${turn}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
