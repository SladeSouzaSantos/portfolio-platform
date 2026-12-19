import "server-only";

import {
  documentClasses, documentTargets,
  type PublicDocumentDetail, type PublicDocumentEntry, type PublicDocumentPage,
} from "../../contracts/bff/public-documents.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import { isPublicProjectId } from "./project-details-query.ts";
import { isRecord, knowledgeProjectsPagination } from "./project-pagination.ts";
import { readPublicDocumentSelection } from "./public-documents-query.ts";

function exact(value: unknown, keys: readonly string[]) {
  if (!isRecord(value) || Object.keys(value).length !== keys.length ||
      !keys.every(key => Object.hasOwn(value, key))) return invalidResponse();
  return value;
}

function text(value: unknown, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit || value.includes("\0")) return invalidResponse();
  return value;
}

function classification(value: unknown): PublicDocumentEntry["classification"] {
  return documentClasses.find(candidate => candidate === value) ?? invalidResponse();
}

function entry(value: unknown): PublicDocumentEntry {
  const result = exact(value, ["id", "title", "classification"]);
  if (!isPublicProjectId(result.id)) return invalidResponse();
  return { id: result.id, title: text(result.title, 250), classification: classification(result.classification) };
}

function detail(id: string, value: unknown): PublicDocumentDetail {
  const data = exact(value, ["entry", "summary", "relations"]);
  const item = entry(data.entry);
  if (item.id !== id || !Array.isArray(data.relations) || data.relations.length > 1000) return invalidResponse();
  const relations = data.relations.map(value => {
    const relation = exact(value, ["type", "id", "name"]);
    const type = documentTargets.find(target => target === relation.type);
    if (!type || !isPublicProjectId(relation.id)) return invalidResponse();
    return { type, id: relation.id, name: text(relation.name, 250) };
  });
  if (new Set(relations.map(value => value.type + ":" + value.id)).size !== relations.length) return invalidResponse();
  return { entry: item, summary: data.summary === null ? null : text(data.summary, 2000), relations };
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function getPublicDocument(config: ServerConfig, input: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicDocumentPage | PublicDocumentDetail> {
  const selection = readPublicDocumentSelection(input);
  let response;
  try {
    response = await transport(config, { operation: "knowledge.public.documents", selection }, context, signal);
  } catch (error) {
    if ("id" in selection && error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus === 404) {
      throw new BffFault("PUBLIC_DOCUMENT_NOT_FOUND");
    }
    throw error;
  }
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  const raw = parseJson(response.body);
  if ("id" in selection) return detail(selection.id, raw);

  const data = exact(raw, ["page", "size", "total", "catalogTotal", "classifications", "items"]);
  const { page, size, filter } = selection.query;
  const { total, catalogTotal } = data;
  const offset = page * size;
  if (data.page !== page || data.size !== size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      typeof catalogTotal !== "number" || !Number.isSafeInteger(catalogTotal) || total < 0 || catalogTotal < total ||
      !Array.isArray(data.classifications) || data.classifications.length > documentClasses.length ||
      new Set(data.classifications).size !== data.classifications.length ||
      (data.classifications.length === 0) !== (catalogTotal === 0) || !Array.isArray(data.items) ||
      data.items.length !== Math.min(size, Math.max(0, total - offset))) return invalidResponse();
  const classifications = data.classifications.map(classification);
  const items = data.items.map(entry);
  if (new Set(items.map(item => item.id)).size !== items.length || items.some(item =>
    !classifications.includes(item.classification) || (filter && item.classification !== filter))) return invalidResponse();
  return { page: page + 1, size, total, catalogTotal, classifications, items,
    hasNext: page < knowledgeProjectsPagination.maxPageIndex && offset + size < total };
}
