import "server-only";
import type { PublicProjectQuery } from "../../contracts/bff/public-project-details.ts";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import { mcpIds, mcpRequest, mcpVersion } from "../mcp/protocol.ts";
import { readToolCall } from "../mcp/tools.ts";
import { readQuestion } from "../portfolio-ai/message.ts";
import type { RequestContext } from "./context.ts";
import { isCorrelationId } from "./context.ts";
import { BffFault } from "./errors.ts";
import { isPublicProjectId, readPublicProjectQuery } from "../knowledge/project-details-query.ts";
import { knowledgeProjectsPagination } from "../knowledge/project-pagination.ts";
import { readPublicCareerSelection, type PublicCareerSelection } from "../knowledge/public-career-query.ts";
import { readPublicLearningSelection } from "../knowledge/public-learning-query.ts";
import { readPublicSourceSelection } from "../knowledge/public-sources-query.ts";

import { readPublicDocumentSelection } from "../knowledge/public-documents-query.ts";

/** Destinos de contratos existentes. Registro não concede autenticação/capacidade. */
const operations = {
  "knowledge.summary": { service: "knowledge", path: "/api/v1/catalog/summary", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.projects": { service: "knowledge", path: "/api/v1/catalog/projects", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.projects": { service: "knowledge", path: "/api/v1/public/projects", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.projects.v2": { service: "knowledge", path: "/api/v2/public/projects", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.project.detail": { service: "knowledge", path: "/api/v2/public/projects", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.experiences": { service: "knowledge", path: "/api/v1/public/experiences", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.education": { service: "knowledge", path: "/api/v1/public/education", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.courses": { service: "knowledge", path: "/api/v1/public/courses", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.competencies": { service: "knowledge", path: "/api/v1/public/competencies", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.sources": { service: "knowledge", path: "/api/v1/public/sources", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.documents": { service: "knowledge", path: "/api/v1/public/documents", method: "GET", accept: "application/json", deadline: "catalog" },
  "knowledge.public.summary": { service: "knowledge", path: "/api/v1/public/summary", method: "GET", accept: "application/json", deadline: "catalog" },
  "mcp.discover": { service: "mcp", path: "", method: "POST", accept: "application/json, text/event-stream", contentType: "application/json", deadline: "discovery", rpc: "server/discover" },
  "mcp.list": { service: "mcp", path: "", method: "POST", accept: "application/json, text/event-stream", contentType: "application/json", deadline: "discovery", rpc: "tools/list" },
  "mcp.call": { service: "mcp", path: "", method: "POST", accept: "application/json, text/event-stream", contentType: "application/json", deadline: "execution", rpc: "tools/call" },
  "assistant.message": { service: "assistant", path: "/portfolio", method: "POST", accept: "text/plain", contentType: "text/plain; charset=utf-8", deadline: "chat" },
  "assistant.public": { service: "assistant", path: "/api/v1/public-chat", method: "POST", accept: "application/json", contentType: "application/json", deadline: "chat" },
} as const;
export type UpstreamOperation = keyof typeof operations;

export { knowledgeProjectsPagination };

type KnowledgeProjectsOperation = "knowledge.projects" | "knowledge.public.projects";

interface PaginatedProjectsRequest<Operation extends KnowledgeProjectsOperation> {
  readonly operation: Operation;
  readonly query: Readonly<{ page: number; size: number }>;
}

export type KnowledgeProjectsRequest = PaginatedProjectsRequest<"knowledge.projects">;
export type KnowledgePublicProjectsRequest = PaginatedProjectsRequest<"knowledge.public.projects">;

export type UpstreamRequest = KnowledgeProjectsRequest | KnowledgePublicProjectsRequest |
  { readonly operation: "knowledge.public.projects.v2"; readonly query: PublicProjectQuery } |
  { readonly operation: "knowledge.public.project.detail"; readonly id: string } |
  { readonly operation: "knowledge.public.experiences" | "knowledge.public.education"; readonly selection: PublicCareerSelection } |
  { readonly operation: "knowledge.public.courses" | "knowledge.public.competencies"; readonly selection: PublicCareerSelection } |
  { readonly operation: "knowledge.public.sources" | "knowledge.public.documents"; readonly selection: PublicCareerSelection } |
  { readonly operation: "knowledge.summary" | "knowledge.public.summary" | "mcp.discover" | "mcp.list" } |
  { readonly operation: "mcp.call"; readonly tool: unknown; readonly arguments: unknown } |
  { readonly operation: "assistant.message"; readonly question: string; readonly sessionId: string } |
  { readonly operation: "assistant.public"; readonly owner: string; readonly command: Readonly<Record<string, unknown>> };

const operationFields = {
  "knowledge.summary": [],
  "knowledge.projects": ["query"],
  "knowledge.public.projects": ["query"],
  "knowledge.public.projects.v2": ["query"],
  "knowledge.public.project.detail": ["id"],
  "knowledge.public.experiences": ["selection"],
  "knowledge.public.education": ["selection"],
  "knowledge.public.courses": ["selection"],
  "knowledge.public.competencies": ["selection"],
  "knowledge.public.sources": ["selection"],
  "knowledge.public.documents": ["selection"],
  "knowledge.public.summary": [],
  "mcp.discover": [],
  "mcp.list": [],
  "mcp.call": ["tool", "arguments"],
  "assistant.message": ["question", "sessionId"],
  "assistant.public": ["owner", "command"],
} satisfies Record<UpstreamOperation, readonly string[]>;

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

function collectionSuffix(selection: PublicCareerSelection): string {
  if ("id" in selection) return "/" + encodeURIComponent(selection.id);
  const { page, size, ...filters } = selection.query;
  return "?" + new URLSearchParams({ page: String(page), size: String(size), ...filters });
}

export function prepareUpstreamRequest(config: ServerConfig, request: UpstreamRequest, context: RequestContext) {
  if (!isServerConfig(config)) throw new BffFault("CONFIGURATION_INVALID");
  if (!request || typeof request.operation !== "string" || !Object.hasOwn(operations, request.operation) || !isCorrelationId(context?.correlationId)) throw new BffFault("REQUEST_INVALID");
  // Impede que uma chamada interna futura encaminhe acidentalmente opções de browser/proxy.
  const acceptsQuery = request.operation === "knowledge.projects" || request.operation === "knowledge.public.projects";
  const fields: readonly string[] = operationFields[request.operation];
  if (!Object.hasOwn(request, "operation") || Object.keys(request).length !== fields.length + 1 || !fields.every(key => Object.hasOwn(request, key))) {
    throw new BffFault("REQUEST_INVALID");
  }
  const operation = operations[request.operation];
  const destination = config.upstreams[operation.service];
  if (request.operation.startsWith("knowledge.public.") && !destination.startsWith("https://")) {
    throw new BffFault("CONFIGURATION_INVALID");
  }
  const headers = new Headers({ Accept: operation.accept, "X-Correlation-ID": context.correlationId });
  if ("contentType" in operation) headers.set("Content-Type", operation.contentType);
  let body: string | undefined;
  if ("rpc" in operation) {
    const tool = request.operation === "mcp.call" ? readToolCall(request.tool, request.arguments) : undefined;
    headers.set("MCP-Protocol-Version", mcpVersion);
    headers.set("Mcp-Method", operation.rpc);
    if (tool) headers.set("Mcp-Name", tool.name);
    body = mcpRequest(operation.rpc, mcpIds[operation.rpc], tool);
  }
  if (request.operation === "assistant.message") {
    if (typeof request.sessionId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(request.sessionId)) {
      throw new BffFault("REQUEST_INVALID");
    }
    headers.set("Session-Id", request.sessionId);
    body = readQuestion(request.question);
  }
  if (request.operation === "assistant.public") {
    if (config.environment !== "test" || !/^https:\/\/127\.0\.0\.1:1972[69]$/.test(destination) ||
        !/^[a-f0-9]{64}$/.test(request.owner)) throw new BffFault("CONFIGURATION_INVALID");
    headers.set("X-Visitor-SHA256", request.owner);
    body = JSON.stringify(request.command);
  }
  if (body !== undefined && Buffer.byteLength(body, "utf8") > config.limits.requestBytes) throw new BffFault("REQUEST_INVALID");
  let suffix = acceptsQuery ? projectsSearch(request.query) : "";
  if (request.operation === "knowledge.public.projects.v2") {
    const { page, size, ...filters } = readPublicProjectQuery(request.query, true);
    suffix = "?" + new URLSearchParams({ page: String(page), size: String(size), ...filters });
  }
  if (request.operation === "knowledge.public.project.detail") {
    if (!isPublicProjectId(request.id)) throw new BffFault("REQUEST_INVALID");
    suffix = "/" + encodeURIComponent(request.id);
  }
  if (request.operation === "knowledge.public.experiences" || request.operation === "knowledge.public.education") {
    const area = request.operation === "knowledge.public.experiences" ? "experiences" : "education";
    suffix = collectionSuffix(readPublicCareerSelection(area, request.selection, true));
  }
  if (request.operation === "knowledge.public.courses" || request.operation === "knowledge.public.competencies") {
    const area = request.operation === "knowledge.public.courses" ? "courses" : "competencies";
    suffix = collectionSuffix(readPublicLearningSelection(area,request.selection,true));
  }
  if (request.operation === "knowledge.public.sources") {
    suffix = collectionSuffix(readPublicSourceSelection(request.selection, true));
  }
  if (request.operation === "knowledge.public.documents") {
    suffix = collectionSuffix(readPublicDocumentSelection(request.selection, true));
  }
  return {
    url: destination + operation.path + suffix,
    timeoutMs: config.deadlines[operation.deadline],
    responseBytes: config.limits.responseBytes,
    init: { method: operation.method, headers, body, redirect: "manual", cache: "no-store", credentials: "omit" } satisfies RequestInit,
    mediaTypes: operation.accept.split(", "),
    rpcId: "rpc" in operation ? mcpIds[operation.rpc] : undefined,
  };
}
