import "server-only";
import { BffFault } from "../http/errors.ts";
import { publicProjectsMaxPage } from "../../contracts/bff/public-projects.ts";

export const knowledgeProjectsPagination = Object.freeze({ maxPageIndex: publicProjectsMaxPage - 1, maxSize: 100, defaultSize: 50 });

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function readProjectPageQuery(input: unknown): Readonly<{ page: number; size: number }> {
  if (!isRecord(input) || Object.keys(input).some(key => key !== "page" && key !== "size")) {
    throw new BffFault("REQUEST_INVALID");
  }
  const page = Object.hasOwn(input, "page") ? input.page : 1;
  const size = Object.hasOwn(input, "size") ? input.size : knowledgeProjectsPagination.defaultSize;
  if (typeof page !== "number" || !Number.isInteger(page) || page < 1 || page > knowledgeProjectsPagination.maxPageIndex + 1 ||
      typeof size !== "number" || !Number.isInteger(size) || size < 1 || size > knowledgeProjectsPagination.maxSize) {
    throw new BffFault("REQUEST_INVALID");
  }
  return { page: page - 1, size };
}
