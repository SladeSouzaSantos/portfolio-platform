import "server-only";

import { publicCatalogMetrics, type PublicCatalogSummary } from "../../contracts/bff/public-catalog-summary.ts";
import type { ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, parseJson } from "../http/payload.ts";
import { isRecord } from "./project-pagination.ts";

function parseSummary(value: unknown): PublicCatalogSummary {
  if (!isRecord(value) || Object.keys(value).length !== publicCatalogMetrics.length) return invalidResponse();
  const entries = publicCatalogMetrics.map(key => {
    const count = value[key];
    if (!Object.hasOwn(value, key) || typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) return invalidResponse();
    return [key, count] as const;
  });
  const summary = Object.fromEntries(entries) as PublicCatalogSummary;
  if (summary.completedCourses > summary.courses || summary.coursesWithCertificate > summary.completedCourses ||
      (summary.courses === 0 && summary.tracks !== 0) ||
      (summary.competencyRelations !== 0 && (
        (summary.skills === 0 && summary.technologies === 0) ||
        (summary.projects === 0 && summary.experiences === 0 && summary.education === 0 && summary.courses === 0)
      ))) return invalidResponse();
  return summary;
}

type Options = { signal?: AbortSignal; transport?: typeof requestUpstream };

export async function getPublicCatalogSummary(config: ServerConfig, context: RequestContext,
  { signal, transport = requestUpstream }: Options = {}): Promise<PublicCatalogSummary> {
  const response = await transport(config, { operation: "knowledge.public.summary" }, context, signal);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
  if (response.status !== 200 || response.contentType !== "application/json") return invalidResponse();
  return parseSummary(parseJson(response.body));
}
