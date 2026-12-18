import "server-only";

import { publicEducationStatuses, type PublicCareerArea, type PublicCareerQuery } from "../../contracts/bff/public-career.ts";
import { BffFault } from "../http/errors.ts";
import { isPublicProjectId, parsePublicCatalogRequest, readPublicProjectQuery } from "./project-details-query.ts";
import { isRecord } from "./project-pagination.ts";

const keys = new Set(["page", "size", "q", "filter", "tag", "order"]);

export type PublicCareerSelection = { id: string } | { query: PublicCareerQuery };

export function readPublicCareerSelection(area: PublicCareerArea, input: unknown, zeroBased = false): PublicCareerSelection {
  const selection = readPublicCollectionSelection(input, zeroBased);
  if (area === "education" && "query" in selection && selection.query.filter &&
      !publicEducationStatuses.some(status => status === selection.query.filter)) throw new BffFault("REQUEST_INVALID");
  return selection;
}

export function readPublicCollectionSelection(input: unknown, zeroBased = false): PublicCareerSelection {
  if (!isRecord(input) || Object.keys(input).length !== 1) throw new BffFault("REQUEST_INVALID");
  if (Object.hasOwn(input, "id") && isPublicProjectId(input.id)) return { id: input.id };
  if (!Object.hasOwn(input, "query") || !isRecord(input.query) || Object.keys(input.query).some(key => !keys.has(key))) {
    throw new BffFault("REQUEST_INVALID");
  }
  const { filter, tag, ...pagination } = input.query;
  const { page, size, q, order, technology } = readPublicProjectQuery({ ...pagination, technology: tag }, zeroBased);
  if (filter !== undefined && (typeof filter !== "string" || filter.length > 120 || /[\u0000-\u001f\u007f-\u009f]/u.test(filter))) {
    throw new BffFault("REQUEST_INVALID");
  }
  const category = typeof filter === "string" ? filter.trim() : "";
  return { query: { page, size, q, filter: category, tag: technology, order } };
}

export function parsePublicCareerRequest(url: URL) {
  return parsePublicCatalogRequest(url, keys);
}
