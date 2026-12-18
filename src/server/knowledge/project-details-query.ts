import "server-only";
import { publicProjectNatures, publicProjectOrders, type PublicProjectQuery } from "../../contracts/bff/public-project-details.ts";
import { BffFault } from "../http/errors.ts";
import { isRecord, readProjectPageQuery } from "./project-pagination.ts";

const listKeys = new Set(["page", "size", "q", "nature", "technology", "quality", "order"]);

export function isPublicProjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/.test(value);
}

function optionalFilter(value: unknown, maximum: number): string {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > maximum || /[\u0000-\u001f\u007f-\u009f]/u.test(value)) {
    throw new BffFault("REQUEST_INVALID");
  }
  return value.trim();
}

export function readPublicProjectQuery(input: unknown, zeroBased = false): PublicProjectQuery {
  if (!isRecord(input) || Object.keys(input).some(key => !listKeys.has(key))) throw new BffFault("REQUEST_INVALID");
  const { page, size } = readProjectPageQuery({
    ...(Object.hasOwn(input, "page") ? { page: zeroBased && typeof input.page === "number" ? input.page + 1 : input.page } : {}),
    ...(Object.hasOwn(input, "size") ? { size: input.size } : {}),
  });
  const { nature = "", quality = "all", order = "nameAsc" } = input;
  if (nature !== "" && !publicProjectNatures.some(value => value === nature) ||
      quality !== "all" && quality !== "incomplete" ||
      !publicProjectOrders.some(value => value === order)) throw new BffFault("REQUEST_INVALID");
  return {
    page, size, q: optionalFilter(input.q, 100), technology: optionalFilter(input.technology, 120),
    nature: nature as PublicProjectQuery["nature"], quality, order: order as PublicProjectQuery["order"],
  };
}

export function parsePublicProjectRequest(url: URL) {
  return parsePublicCatalogRequest(url, listKeys);
}

export function parsePublicCatalogRequest(url: URL, allowedKeys: ReadonlySet<string>) {
  if (url.search.length > 3500) throw new BffFault("REQUEST_INVALID");
  const input: Record<string, string | number> = {};
  for (const [name, value] of url.searchParams) {
    if ((!allowedKeys.has(name) && name !== "id") || Object.hasOwn(input, name)) throw new BffFault("REQUEST_INVALID");
    if (name === "page" || name === "size") {
      if (!/^[1-9]\d{0,4}$/.test(value)) throw new BffFault("REQUEST_INVALID");
      input[name] = Number(value);
    } else input[name] = value;
  }
  if (Object.hasOwn(input, "id")) {
    if (Object.keys(input).length !== 1 || !isPublicProjectId(input.id)) throw new BffFault("REQUEST_INVALID");
    return { id: input.id } as const;
  }
  return { query: input } as const;
}
