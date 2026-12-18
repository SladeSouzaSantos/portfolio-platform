import "server-only";
import { BffFault } from "../http/errors.ts";

export const maxQuestionLength = 4_000;
const javaBlank = /^[\u0009-\u000d\u001c-\u0020\u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000]*$/u;

export function readQuestion(value: unknown): string {
  if (typeof value !== "string" || value.length > maxQuestionLength || javaBlank.test(value) ||
      /[\uD800-\uDFFF]/u.test(value)) throw new BffFault("REQUEST_INVALID");
  return value;
}
