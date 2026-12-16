import "server-only";
import type { ServerConfig } from "../config/environment.ts";
import type { RequestContext } from "./context.ts";
import { BffFault } from "./errors.ts";
import type { UpstreamRequest } from "./upstreams.ts";

/** Fronteira para uso futuro. I-02 não habilita chamadas, mesmo em DEV/TEST. */
export function requestUpstream(
  config: ServerConfig,
  request: UpstreamRequest,
  context: RequestContext,
  signal?: AbortSignal,
): Promise<never>;
export async function requestUpstream(): Promise<never> {
  throw new BffFault("INTEGRATION_DISABLED");
}
