import "server-only";

import {
  publicEducationStatuses, type PublicCareerArea, type PublicCareerDetail, type PublicCareerEntry, type PublicCareerPage,
} from "../../contracts/bff/public-career.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import { isPublicProjectId } from "./project-details-query.ts";
import { isRecord, knowledgeProjectsPagination } from "./project-pagination.ts";
import { readPublicCareerSelection } from "./public-career-query.ts";

const entryKeys = ["id", "title", "organization", "category", "status", "startPeriod", "endPeriod", "expectedWindow", "currentAsOf", "tags", "areas"] as const;
const month = /^\d{4}-(0[1-9]|1[0-2])$/u;
const date = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u;

function record(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) return invalidResponse();
  return value;
}

function text(value: unknown, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit || value.includes("\0")) return invalidResponse();
  return value;
}

function optional(value: unknown, limit: number): string | null {
  return value === null ? null : text(value, limit);
}

function strings(input: unknown, count: number, length: number) {
  if (!Array.isArray(input) || input.length > count) return invalidResponse();
  const values = input.map(value => text(value, length));
  if (new Set(values).size !== values.length) return invalidResponse();
  return values;
}

function entry(area: PublicCareerArea, input: unknown): PublicCareerEntry {
  const data = record(input, entryKeys);
  if (!isPublicProjectId(data.id)) return invalidResponse();
  const status = publicEducationStatuses.find(item => item === data.status) ?? null;
  if (status === null && data.status !== null) return invalidResponse();
  const category = optional(data.category, 120), startPeriod = optional(data.startPeriod, 10), endPeriod = optional(data.endPeriod, 120);
  const expectedWindow = optional(data.expectedWindow, 120), currentAsOf = optional(data.currentAsOf, 10);
  const tags = strings(data.tags, 60, 120), areas = strings(data.areas, 60, 120);
  if (area === "experiences") {
    if (status || category || expectedWindow || (startPeriod && !month.test(startPeriod)) ||
        (endPeriod && !month.test(endPeriod)) || (startPeriod && endPeriod && startPeriod > endPeriod) ||
        (currentAsOf && (!date.test(currentAsOf) || endPeriod))) return invalidResponse();
  } else if (areas.length || startPeriod || currentAsOf || (endPeriod && status !== "completed") ||
      (expectedWindow && (!status || status === "completed"))) return invalidResponse();
  return { id: data.id, title: text(data.title, 250), organization: text(data.organization, 250),
    category, status, startPeriod, endPeriod, expectedWindow, currentAsOf, tags, areas };
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function getPublicCareer(config: ServerConfig, area: PublicCareerArea, input: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicCareerPage | PublicCareerDetail> {
  const selection = readPublicCareerSelection(area, input);
  const operation = area === "experiences" ? "knowledge.public.experiences" : "knowledge.public.education";
  let response;
  try {
    response = await transport(config, { operation, selection }, context, signal);
  } catch (error) {
    if ("id" in selection && error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus === 404) {
      throw new BffFault("PUBLIC_CAREER_RECORD_NOT_FOUND");
    }
    throw error;
  }
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  const raw = parseJson(response.body);
  if ("id" in selection) {
    const result = record(raw, ["entry", "descriptions", "projects"]);
    const item = entry(area, result.entry);
    if (item.id !== selection.id || !Array.isArray(result.projects) || result.projects.length > 60) return invalidResponse();
    const descriptions = strings(result.descriptions, 40, 8000);
    const projects = result.projects.map(project => {
      const relation = record(project, ["id", "name"]);
      if (!isPublicProjectId(relation.id)) return invalidResponse();
      return { id: relation.id, name: text(relation.name, 250) };
    });
    if (new Set(projects.map(project => project.id)).size !== projects.length ||
        (area === "education" && (projects.length || descriptions.length))) return invalidResponse();
    return { entry: item, descriptions, projects };
  }

  const data = record(raw, ["page", "size", "total", "catalogTotal", "filters", "tagOptions", "items"]);
  const { total, catalogTotal } = data;
  const { page, size, filter, tag } = selection.query;
  const offset = page * size;
  if (data.page !== page || data.size !== size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      typeof catalogTotal !== "number" || !Number.isSafeInteger(catalogTotal) || total < 0 || catalogTotal < total ||
      !Array.isArray(data.items) || data.items.length !== Math.min(size, Math.max(0, total - offset))) return invalidResponse();
  const filters = strings(data.filters, 1000, 120), tagOptions = strings(data.tagOptions, 1000, 120);
  const items = data.items.map(item => entry(area, item));
  if (new Set(items.map(item => item.id)).size !== items.length ||
      (area === "education" && filters.some(value => !publicEducationStatuses.some(status => status === value))) ||
      items.some(item => (filter && (area === "experiences" ? !item.areas.includes(filter) : item.status !== filter)) ||
                         (tag && !item.tags.includes(tag)) || item.tags.some(value => !tagOptions.includes(value)) ||
                         (area === "experiences" ? item.areas.some(value => !filters.includes(value)) : item.status && !filters.includes(item.status)))) {
    return invalidResponse();
  }
  return { page: page + 1, size, total, catalogTotal, filters, tagOptions, items,
    hasNext: page < knowledgeProjectsPagination.maxPageIndex && offset + size < total };
}
