import "server-only";
import { BffFault } from "../http/errors.ts";

import { questionIssue } from "../../contracts/bff/portfolio-ai-chat.ts";
export { maxQuestionLength } from "../../contracts/bff/portfolio-ai-chat.ts";

export function readQuestion(value: unknown): string {
  if (typeof value !== "string" || questionIssue(value)) throw new BffFault("REQUEST_INVALID");
  return value;
}
