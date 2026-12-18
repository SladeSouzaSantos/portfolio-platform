import "server-only";
import {
  publicProjectNatures, type PublicProjectDetail, type PublicProjectDetailsPage, type PublicProjectSummary,
} from "../../contracts/bff/public-project-details.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import type { UpstreamResponse } from "../http/transport.ts";
import { isPublicProjectId, readPublicProjectQuery } from "./project-details-query.ts";
import { isRecord, knowledgeProjectsPagination } from "./project-pagination.ts";

function record(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) {
    return invalidResponse();
  }
  return value;
}

function string(value: unknown, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit) return invalidResponse();
  return value;
}

function optional(value: unknown, limit: number): string | null {
  return value === null ? null : string(value, limit);
}

function names(value: unknown, limit: number): readonly string[] {
  if (!Array.isArray(value) || value.length > limit) return invalidResponse();
  const items = value.map(entry => string(entry, 120));
  if (new Set(items).size !== items.length) return invalidResponse();
  return items;
}

export function readPublicProjectLink(value: unknown): string | null {
  if (value === null) return null;
  const raw = string(value, 2000);
  try {
    const url = new URL(raw);
    if (!raw.startsWith("https://") || /[\\\s]/u.test(raw) || url.protocol !== "https:" || url.username || url.password ||
        !/^[a-z][a-z0-9.-]*\.[a-z][a-z0-9-]*$/iu.test(url.hostname) || /\.(?:local|localhost|internal)$/iu.test(url.hostname)) {
      return invalidResponse();
    }
  } catch {
    return invalidResponse();
  }
  return raw;
}

const summaryKeys = ["id", "name", "summary", "nature", "applicationType", "technologies"] as const;

function summary(item: Record<string, unknown>): PublicProjectSummary {
  if (!isPublicProjectId(item.id)) return invalidResponse();
  const nature = publicProjectNatures.find(candidate => candidate === item.nature);
  if (item.nature !== null && nature === undefined) return invalidResponse();
  return { id: item.id, name: string(item.name, 250), summary: optional(item.summary, 2000),
    nature: nature ?? null, applicationType: optional(item.applicationType, 120), technologies: names(item.technologies, 60) };
}

function payload(response: UpstreamResponse): unknown {
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  return parseJson(response.body);
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function listPublicProjectDetails(config: ServerConfig, input: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicProjectDetailsPage> {
  const query = readPublicProjectQuery(input);
  const response = await transport(config, { operation: "knowledge.public.projects.v2", query }, context, signal);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  const data = record(payload(response), ["page", "size", "total", "catalogTotal", "technologyOptions", "items"]);
  const { page, size, total, catalogTotal, items } = data;
  const offset = query.page * query.size;
  if (page !== query.page || size !== query.size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      typeof catalogTotal !== "number" || !Number.isSafeInteger(catalogTotal) || total < 0 || catalogTotal < total ||
      !Array.isArray(items) || items.length !== Math.min(query.size, Math.max(0, total - offset))) return invalidResponse();
  const options = names(data.technologyOptions, 1000);
  const projected = items.map(item => summary(record(item, summaryKeys)));
  const available = new Set(options);
  if (new Set(projected.map(item => item.id)).size !== projected.length ||
      projected.some(item => item.technologies.some(name => !available.has(name)))) return invalidResponse();
  return { page: query.page + 1, size: query.size, total, catalogTotal, technologyOptions: options, items: projected,
    hasNext: query.page < knowledgeProjectsPagination.maxPageIndex && offset + query.size < total };
}

export async function getPublicProjectDetails(config: ServerConfig, id: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicProjectDetail> {
  if (!isPublicProjectId(id)) throw new BffFault("REQUEST_INVALID");
  let response;
  try {
    response = await transport(config, { operation: "knowledge.public.project.detail", id }, context, signal);
  } catch (error) {
    if (error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus === 404) {
      throw new BffFault("PUBLIC_PROJECT_NOT_FOUND");
    }
    throw error;
  }
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  const item = record(payload(response), [...summaryKeys, "technicalSummary", "repositoryUrl", "demoUrl"]);
  const common = summary(item);
  if (common.id !== id) return invalidResponse();
  return { ...common, technicalSummary: optional(item.technicalSummary, 8000), repositoryUrl: readPublicProjectLink(item.repositoryUrl), demoUrl: readPublicProjectLink(item.demoUrl) };
}
