import "server-only";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import type { UpstreamResponse } from "../http/transport.ts";
import { knowledgeProjectsPagination, type KnowledgeProjectsRequest } from "../http/upstreams.ts";

/** Projeção interna do catálogo. A publicação exige um recorte autorizado no domínio. */
export interface KnowledgeProjectsPage {
  readonly page: number;
  readonly size: number;
  readonly hasNext: boolean;
  readonly items: readonly Readonly<{ id: string; name: string }>[];
}

type ProjectsTransport = (
  config: ServerConfig,
  request: KnowledgeProjectsRequest,
  context: RequestContext,
  signal?: AbortSignal,
) => Promise<UpstreamResponse>;

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function pageQuery(input: unknown): KnowledgeProjectsRequest["query"] {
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

function projectItem(value: unknown) {
  if (!isRecord(value)) return;
  const { id, name, nature, role, visibility, verificationStatus, technologies } = value;
  if (typeof id !== "string" || !id.trim() || typeof name !== "string" || !name.trim() ||
      typeof nature !== "string" || typeof role !== "string" || typeof visibility !== "string" ||
      (verificationStatus !== null && typeof verificationStatus !== "string") ||
      !Array.isArray(technologies) || !technologies.every(technology => typeof technology === "string")) {
    return;
  }
  return Object.freeze({ id, name });
}

function projectPage(response: UpstreamResponse, query: KnowledgeProjectsRequest["query"]): KnowledgeProjectsPage {
  const invalid = () => new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown", response.status, response.upstreamCorrelationId);
  if (response.status !== 200 || response.contentType !== "application/json") throw invalid();

  let payload: unknown;
  try {
    payload = JSON.parse(response.body);
  } catch {
    throw invalid();
  }
  if (!isRecord(payload)) throw invalid();
  const { page, size, total, items } = payload;
  if (page !== query.page || size !== query.size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      total < 0 || !Array.isArray(items) || items.length > query.size) {
    throw invalid();
  }
  const offset = query.page * query.size;
  if (items.length > 0 && total < offset + items.length) throw invalid();

  const ids = new Set<string>();
  const projected = items.map((item: unknown) => {
    const project = projectItem(item);
    if (!project || ids.has(project.id)) throw invalid();
    ids.add(project.id);
    return project;
  });
  return Object.freeze({
    page: query.page + 1,
    size: query.size,
    hasNext: query.page < knowledgeProjectsPagination.maxPageIndex && offset + query.size < total,
    items: Object.freeze(projected),
  });
}

/** A chamada normal passa pelo BFF desabilitado. Os testes injetam um transporte de fixtures. */
export async function listKnowledgeProjects(
  config: ServerConfig,
  input: unknown,
  context: RequestContext,
  { signal, transport = requestUpstream }: { signal?: AbortSignal; transport?: ProjectsTransport } = {},
): Promise<KnowledgeProjectsPage> {
  const query = pageQuery(input);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
  const response = await transport(config, { operation: "knowledge.projects", query }, context, signal);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  return projectPage(response, query);
}
