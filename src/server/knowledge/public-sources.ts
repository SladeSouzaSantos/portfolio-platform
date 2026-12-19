import "server-only";

import {
  sourceClasses, sourceOwners, sourceTargets, sourceTypes,
  type PublicSourceDetail, type PublicSourceEntry, type PublicSourcePage, type PublicSourceRelation,
} from "../../contracts/bff/public-sources.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import { isPublicProjectId } from "./project-details-query.ts";
import { isRecord, knowledgeProjectsPagination } from "./project-pagination.ts";
import { readPublicProjectLink } from "./public-project-details.ts";
import { readPublicSourceSelection } from "./public-sources-query.ts";

function record(value: unknown, keys: readonly string[]) {
  if (!isRecord(value) || Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) return invalidResponse();
  return value;
}

function text(value: unknown, size: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > size || value.includes("\0")) return invalidResponse();
  return value;
}

function choice<T extends string>(value: unknown, allowed: readonly T[]): T {
  return allowed.find(entry => entry === value) ?? invalidResponse();
}

function facets<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value) || value.length > allowed.length || new Set(value).size !== value.length) return invalidResponse();
  return value.map(item => choice(item, allowed));
}

function entry(value: unknown): PublicSourceEntry {
  const result = record(value, ["id", "title", "summary", "ownerType", "originType", "classification"]);
  if (!isPublicProjectId(result.id)) return invalidResponse();
  const ownerType = choice(result.ownerType, sourceOwners);
  const originType = choice(result.originType, sourceTypes);
  const classification = choice(result.classification, sourceClasses);
  const expected = originType === "course_evidence" ? "documented" : originType === "portfolio_record" ? "declared" : "reference";
  if (classification !== expected || (ownerType === "courses") !== (originType === "course_evidence") ||
      (originType === "source_code" && ownerType !== "projects")) return invalidResponse();
  return { id: result.id, title: text(result.title, 250), summary: result.summary === null ? null : text(result.summary, 2000),
    ownerType, originType, classification };
}

function detail(id: string, value: unknown): PublicSourceDetail {
  const data = record(value, ["entry", "url", "relations"]);
  const item = entry(data.entry);
  const url = readPublicProjectLink(data.url);
  if (url) {
    const parsed = new URL(url);
    if (/[?#@\\]/u.test(url) || /\.(?:test|invalid)$/iu.test(parsed.hostname)) return invalidResponse();
  }
  if (item.id !== id || !Array.isArray(data.relations) || data.relations.length > 1000) return invalidResponse();
  const relations: PublicSourceRelation[] = data.relations.map(value => {
    const relation = record(value, ["type", "id", "name"]);
    const type = choice(relation.type, sourceTargets);
    if (!isPublicProjectId(relation.id) ||
        (type === "competencies" ? item.ownerType === "courses" || !relation.id.startsWith("technology-") : type !== item.ownerType)) {
      return invalidResponse();
    }
    return { type, id: relation.id, name: text(relation.name, 250) };
  });
  if (new Set(relations.map(relation => relation.type + ":" + relation.id)).size !== relations.length ||
      relations.filter(relation => relation.type === item.ownerType).length > 1) return invalidResponse();
  return { entry: item, url, relations };
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function getPublicSource(config: ServerConfig, input: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicSourcePage | PublicSourceDetail> {
  const selection = readPublicSourceSelection(input);
  let response;
  try {
    response = await transport(config, { operation: "knowledge.public.sources", selection }, context, signal);
  } catch (error) {
    if ("id" in selection && error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus === 404) {
      throw new BffFault("PUBLIC_SOURCE_NOT_FOUND");
    }
    throw error;
  }
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  const raw = parseJson(response.body);
  if ("id" in selection) return detail(selection.id, raw);

  const data = record(raw, ["page", "size", "total", "catalogTotal", "classifications", "owners", "items"]);
  const { page, size, filter, tag } = selection.query;
  const { total, catalogTotal } = data;
  const offset = page * size;
  if (data.page !== page || data.size !== size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      typeof catalogTotal !== "number" || !Number.isSafeInteger(catalogTotal) || total < 0 || catalogTotal < total ||
      !Array.isArray(data.items) || data.items.length !== Math.min(size, Math.max(0, total - offset))) return invalidResponse();
  const classifications = facets(data.classifications, sourceClasses);
  const owners = facets(data.owners, sourceOwners);
  const items = data.items.map(entry);
  if (new Set(items.map(item => item.id)).size !== items.length || items.some(item =>
    !classifications.includes(item.classification) || !owners.includes(item.ownerType) ||
    (filter && item.classification !== filter) || (tag && item.ownerType !== tag))) return invalidResponse();
  return { page: page + 1, size, total, catalogTotal, classifications, owners, items,
    hasNext: page < knowledgeProjectsPagination.maxPageIndex && offset + size < total };
}
