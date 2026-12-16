import "server-only";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import type { RequestContext } from "./context.ts";
import { isCorrelationId } from "./context.ts";
import { BffFault } from "./errors.ts";

/** Destinos de contratos existentes. Registro não concede autenticação/capacidade. */
const operations = {
  "knowledge.summary": { service: "knowledge", path: "/api/v1/catalog/summary", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.projects": { service: "knowledge", path: "/api/v1/catalog/projects", method: "GET", accept: "application/json", deadline: "catalog" },
  "mcp.exchange": { service: "mcp", path: "", method: "POST", accept: "application/json, text/event-stream", contentType: "application/json", deadline: "execution" },
  "assistant.message": { service: "assistant", path: "/portfolio", method: "POST", accept: "text/plain", contentType: "text/plain; charset=utf-8", deadline: "chat" },
} as const;
export type UpstreamOperation = keyof typeof operations;

export const knowledgeProjectsPagination = Object.freeze({ maxPageIndex: 10_000, maxSize: 100, defaultSize: 50 });

export interface KnowledgeProjectsRequest {
  readonly operation: "knowledge.projects";
  readonly query: Readonly<{ page: number; size: number }>;
  readonly body?: never;
}

export type UpstreamRequest = KnowledgeProjectsRequest | {
  readonly operation: Exclude<UpstreamOperation, "knowledge.projects">;
  readonly body?: string;
};

function projectsSearch(query: unknown): string {
  if (!query || typeof query !== "object" || Array.isArray(query) ||
      !Object.hasOwn(query, "page") || !Object.hasOwn(query, "size") || Object.keys(query).length !== 2) {
    throw new BffFault("REQUEST_INVALID");
  }
  const { page, size } = query as Record<string, unknown>;
  if (typeof page !== "number" || !Number.isInteger(page) || page < 0 || page > knowledgeProjectsPagination.maxPageIndex ||
      typeof size !== "number" || !Number.isInteger(size) || size < 1 || size > knowledgeProjectsPagination.maxSize) {
    throw new BffFault("REQUEST_INVALID");
  }
  return "?" + new URLSearchParams({ page: String(page), size: String(size) });
}

export function prepareUpstreamRequest(config: ServerConfig, request: UpstreamRequest, context: RequestContext) {
  if (!isServerConfig(config)) throw new BffFault("CONFIGURATION_INVALID");
  if (!request || typeof request.operation !== "string" || !Object.hasOwn(operations, request.operation) || !isCorrelationId(context?.correlationId)) throw new BffFault("REQUEST_INVALID");
  // Impede que uma chamada interna futura encaminhe acidentalmente opções de browser/proxy.
  const acceptsQuery = request.operation === "knowledge.projects";
  if (Object.keys(request).some(key => key !== "operation" && key !== "body" && !(acceptsQuery && key === "query"))) {
    throw new BffFault("REQUEST_INVALID");
  }
  const operation = operations[request.operation];
  if ((operation.method === "GET" && request.body !== undefined) || (operation.method === "POST" && typeof request.body !== "string")) throw new BffFault("REQUEST_INVALID");
  if (request.body !== undefined && Buffer.byteLength(request.body, "utf8") > config.limits.requestBytes) {
    throw new BffFault("REQUEST_INVALID");
  }
  const headers = new Headers({ Accept: operation.accept, "X-Correlation-ID": context.correlationId });
  if ("contentType" in operation) headers.set("Content-Type", operation.contentType);
  return {
    url: config.upstreams[operation.service] + operation.path + (acceptsQuery ? projectsSearch(request.query) : ""),
    timeoutMs: config.deadlines[operation.deadline],
    responseBytes: config.limits.responseBytes,
    init: { method: operation.method, headers, body: request.body, redirect: "manual", cache: "no-store", credentials: "omit" } satisfies RequestInit,
    mediaTypes: operation.accept.split(", "),
  };
}
