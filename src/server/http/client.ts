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
  if (process.env.NODE_ENV !== "development" || !isServerConfig(config) || !config.publicProjectsDevEnabled ||
      (request.operation !== "knowledge.public.projects" &&
       !(config.publicProjectDetailsDevEnabled && (request.operation === "knowledge.public.projects.v2" ||
         request.operation === "knowledge.public.project.detail")))) {
    throw new BffFault("INTEGRATION_DISABLED");
  }
  return executeHttpRequest(config, request, context, fetch, signal);
}
