import "server-only";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import type { UpstreamResponse } from "../http/transport.ts";
import { knowledgeProjectsPagination, type KnowledgePublicProjectsRequest } from "../http/upstreams.ts";
import { isRecord, readProjectPageQuery } from "./project-pagination.ts";

export interface PublicProjectsPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly hasNext: boolean;
  readonly items: readonly Readonly<{ id: string; name: string }>[];
}

type PublicProjectsTransport = (
  config: ServerConfig,
  request: KnowledgePublicProjectsRequest,
  context: RequestContext,
  signal?: AbortSignal,
) => Promise<UpstreamResponse>;

function publicPage(response: UpstreamResponse, query: KnowledgePublicProjectsRequest["query"]): PublicProjectsPage {
  const invalid = () => new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown", response.status, response.upstreamCorrelationId);
  if (response.status !== 200 || response.contentType !== "application/json") throw invalid();

  let payload: unknown;
  try {
    payload = JSON.parse(response.body);
  } catch {
    throw invalid();
  }
  if (!isRecord(payload) || Object.keys(payload).length !== 4) throw invalid();
  const { page, size, total, items } = payload;
  if (page !== query.page || size !== query.size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      total < 0 || !Array.isArray(items)) throw invalid();

  const offset = query.page * query.size;
  if (items.length !== Math.min(query.size, Math.max(0, total - offset))) throw invalid();

  const ids = new Set<string>();
  const projected = items.map((item: unknown) => {
    if (!isRecord(item) || Object.keys(item).length !== 2) throw invalid();
    const { id, name } = item;
    if (typeof id !== "string" || !id.trim() || ids.has(id) || typeof name !== "string" || !name.trim()) throw invalid();
    ids.add(id);
    return Object.freeze({ id, name });
  });
  return Object.freeze({
    page: query.page + 1,
    size: query.size,
    total,
    hasNext: query.page < knowledgeProjectsPagination.maxPageIndex && offset + query.size < total,
    items: Object.freeze(projected),
  });
}

export async function listPublicKnowledgeProjects(
  config: ServerConfig,
  input: unknown,
  context: RequestContext,
  { signal, transport = requestUpstream }: { signal?: AbortSignal; transport?: PublicProjectsTransport } = {},
): Promise<PublicProjectsPage> {
  const query = readProjectPageQuery(input);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
  const response = await transport(config, { operation: "knowledge.public.projects", query }, context, signal);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  return publicPage(response, query);
}
