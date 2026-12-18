import "server-only";

import {
  competencyBases, competencyKinds, competencyTargets, courseStatuses, technologyCategories,
  type PublicCompetency, type PublicCourse, type PublicLearningArea, type PublicLearningDetail,
  type PublicLearningEntry, type PublicLearningPage, type PublicLearningRelation,
} from "../../contracts/bff/public-learning.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import { isPublicProjectId } from "./project-details-query.ts";
import { isRecord, knowledgeProjectsPagination } from "./project-pagination.ts";
import { readPublicProjectLink } from "./public-project-details.ts";
import { readPublicLearningSelection } from "./public-learning-query.ts";

function record(value: unknown, keys: readonly string[]) {
  if (!isRecord(value) || Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) return invalidResponse();
  return value;
}
function text(value: unknown, size: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > size || value.includes("\0")) return invalidResponse();
  return value;
}
function optional(value: unknown, size: number) {
  return value === null ? null : text(value, size);
}
function list<T>(value: unknown, max: number, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) return invalidResponse();
  const result = value.map(read);
  if (new Set(result).size !== result.length) return invalidResponse();
  return result;
}
function choice<T extends string>(value: unknown, allowed: readonly T[]): T {
  return allowed.find(entry => entry === value) ?? invalidResponse();
}

function course(raw: unknown): PublicCourse {
  const item = record(raw, ["id","name","provider","status","hours","tracks"]);
  if (!isPublicProjectId(item.id) ||
      (item.hours !== null && (typeof item.hours !== "number" || !Number.isSafeInteger(item.hours) || item.hours < 0))) return invalidResponse();
  return { id: item.id, name: text(item.name,250), provider: text(item.provider,250), hours: item.hours,
    status: item.status === null ? null : choice(item.status,courseStatuses), tracks: list(item.tracks,60,name=>text(name,120)) };
}

function competency(raw: unknown): PublicCompetency {
  const item = record(raw, ["id","name","kind","category","contexts"]);
  const kind = choice(item.kind,competencyKinds);
  if (!isPublicProjectId(item.id) || !item.id.startsWith(kind + "-") || (kind === "skill" && item.category !== null)) return invalidResponse();
  return { id: item.id, name: text(item.name,250), kind,
    category: item.category === null ? null : choice(item.category,technologyCategories),
    contexts: list(item.contexts,competencyBases.length,value=>choice(value,competencyBases)) };
}

function relation(raw: unknown): PublicLearningRelation {
  const item = record(raw, ["type","id","name","basis"]);
  if (!isPublicProjectId(item.id)) return invalidResponse();
  return { id:item.id, name:text(item.name,250), type:choice(item.type,competencyTargets), basis:choice(item.basis,competencyBases) };
}

function detail(area: PublicLearningArea, id: string, raw: unknown): PublicLearningDetail {
  const value = record(raw, ["entry","details"]);
  if (area === "courses") {
    const entry = course(value.entry);
    const rawDetails = record(value.details,["completedOn","certificateTitle","evidenceLabel","evidenceUrl"]);
    const completedOn = optional(rawDetails.completedOn,10);
    const certificateTitle = optional(rawDetails.certificateTitle,250);
    const evidenceLabel = optional(rawDetails.evidenceLabel,250);
    const evidenceUrl = readPublicProjectLink(rawDetails.evidenceUrl);
    if (entry.id !== id || (completedOn && !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u.test(completedOn)) ||
        ((completedOn || certificateTitle) && entry.status !== "completed") || (evidenceUrl && !evidenceLabel)) return invalidResponse();
    return { entry, details:{ completedOn,certificateTitle,evidenceLabel,evidenceUrl } };
  }
  const entry = competency(value.entry);
  const relations = list(record(value.details,["relations"]).relations,1000,relation);
  const contexts = new Set(relations.map(item=>item.basis));
  if (entry.id !== id || contexts.size !== entry.contexts.length || entry.contexts.some(item=>!contexts.has(item)) ||
      new Set(relations.map(item=>[item.type,item.id,item.basis].join(":"))).size !== relations.length) return invalidResponse();
  return { entry, details:{ relations } };
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function getPublicLearning(config: ServerConfig, area: PublicLearningArea, input: unknown, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicLearningPage | PublicLearningDetail> {
  const selection = readPublicLearningSelection(area,input);
  const operation = area === "courses" ? "knowledge.public.courses" : "knowledge.public.competencies";
  let response;
  try {
    response = await transport(config,{ operation,selection },context,signal);
  } catch (error) {
    if ("id" in selection && error instanceof BffFault && error.code === "UPSTREAM_HTTP_ERROR" && error.upstreamStatus === 404) {
      throw new BffFault("PUBLIC_LEARNING_RECORD_NOT_FOUND");
    }
    throw error;
  }
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED","unknown");
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  const raw = parseJson(response.body);
  if ("id" in selection) return detail(area,selection.id,raw);

  const data = record(raw,["page","size","total","catalogTotal","filters","tagOptions","items"]);
  const { page,size,filter,tag } = selection.query;
  const { total,catalogTotal } = data;
  const offset = page * size;
  if (data.page !== page || data.size !== size || typeof total !== "number" || !Number.isSafeInteger(total) ||
      typeof catalogTotal !== "number" || !Number.isSafeInteger(catalogTotal) || total < 0 || catalogTotal < total ||
      !Array.isArray(data.items) || data.items.length !== Math.min(size,Math.max(0,total-offset))) return invalidResponse();
  const filters = list(data.filters,100,value=>choice(value,area === "courses" ? courseStatuses : competencyKinds));
  const options = list(data.tagOptions,1000,value=>area === "courses" ? text(value,120) : choice(value,competencyBases));
  const items: PublicLearningEntry[] = data.items.map(item => area === "courses" ? course(item) : competency(item));
  if (new Set(items.map(item=>item.id)).size !== items.length || items.some(item=>{
    const key = "provider" in item ? item.status : item.kind;
    const tags: readonly string[] = "provider" in item ? item.tracks : item.contexts;
    return (key && !filters.some(value=>value===key)) || (filter && key!==filter) ||
      (tag && !tags.includes(tag)) || tags.some(value=>!options.includes(value));
  })) return invalidResponse();
  return { page:page+1,size,total,catalogTotal,filters,tagOptions:options,items,
    hasNext:page<knowledgeProjectsPagination.maxPageIndex && offset+size<total };
}
