import "server-only";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import type { RequestContext } from "./context.ts";
import { BffFault } from "./errors.ts";
import { executeHttpRequest, type UpstreamResponse } from "./transport.ts";
import type { UpstreamRequest } from "./upstreams.ts";

export async function requestUpstream(
  config: ServerConfig,
  request: UpstreamRequest,
  context: RequestContext,
  signal?: AbortSignal,
): Promise<UpstreamResponse> {
  if (process.env.NODE_ENV !== "development" || !isServerConfig(config)) throw new BffFault("INTEGRATION_DISABLED");
  const allowed = (config.publicProjectsDevEnabled && request.operation === "knowledge.public.projects") ||
    (config.publicProjectDetailsDevEnabled && (request.operation === "knowledge.public.projects.v2" ||
      request.operation === "knowledge.public.project.detail")) ||
    (config.publicCareerDevEnabled && (request.operation === "knowledge.public.experiences" ||
      request.operation === "knowledge.public.education")) ||
    (config.publicLearningDevEnabled && (request.operation === "knowledge.public.courses" ||
      request.operation === "knowledge.public.competencies")) ||
    (config.publicSourcesDevEnabled && request.operation === "knowledge.public.sources") ||
    (config.publicDocumentsDevEnabled && request.operation === "knowledge.public.documents") ||
    (config.publicDashboardDevEnabled && request.operation === "knowledge.public.summary");
  if (!allowed) {
    throw new BffFault("INTEGRATION_DISABLED");
  }
  return executeHttpRequest(config, request, context, fetch, signal);
}
