import "server-only";
import { projectDetailsTool, type ProjectDetailsTrialResult } from "../../contracts/bff/mcp-project-trial.ts";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import type { requestUpstream } from "../http/client.ts";
import { createRequestContext } from "../http/context.ts";
import { BffFault, toSafeBffError } from "../http/errors.ts";
import { invalidResponse } from "../http/payload.ts";
import { discoverMcp } from "./adapter.ts";
import { readProjectDetailsData } from "./results.ts";
import { readToolCall } from "./tools.ts";

export const projectDetailsTestCapability = "mcp.getProjectDetails.execute";

export interface ProjectDetailsTestGrant {
  readonly sessionKey: string;
  readonly subject: string;
  readonly expiresAt: number;
  readonly capabilities: readonly string[];
  readonly projectIds: readonly string[];
}

/** Offline TEST entry point. It has no Route Handler or default transport. */
export function createProjectDetailsTrial(
  config: ServerConfig,
  resolveTestGrant: () => ProjectDetailsTestGrant | undefined,
  transport: typeof requestUpstream,
) {
  return async (args: unknown, signal?: AbortSignal): Promise<ProjectDetailsTrialResult> => {
    const context = createRequestContext();
    let dispatched = false;
    try {
      if (!isServerConfig(config) || config.environment !== "test") throw new BffFault("INTEGRATION_DISABLED");
      const id = readToolCall(projectDetailsTool, args).arguments.id!.toLowerCase();
      const initial = resolveTestGrant();

      function authorize() {
        if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
        const grant = resolveTestGrant();
        if (!initial?.sessionKey || !initial.subject || !grant) throw new BffFault("SESSION_REQUIRED");
        if (grant.sessionKey !== initial.sessionKey || grant.subject !== initial.subject ||
            !Number.isSafeInteger(grant.expiresAt) || !Number.isSafeInteger(initial.expiresAt) ||
            Math.min(grant.expiresAt, initial.expiresAt) <= Date.now()) throw new BffFault("SESSION_EXPIRED");
        if (!grant.capabilities.includes(projectDetailsTestCapability) || !grant.projectIds.includes(id)) {
          throw new BffFault("ACCESS_DENIED");
        }
      }

      authorize();
      const client = await discoverMcp(config, context, {
        signal,
        allowedTools: [projectDetailsTool],
        transport: (cfg, operation, ctx, transportSignal) => {
          authorize();
          if (operation.operation === "mcp.call") {
            if (operation.tool !== projectDetailsTool ||
                readToolCall(projectDetailsTool, operation.arguments).arguments.id !== id) throw new BffFault("ACCESS_DENIED");
            dispatched = true;
          }
          return transport(cfg, operation, ctx, transportSignal);
        },
      });
      const result = await client.execute(projectDetailsTool, { id }, context, signal);
      authorize();
      if (result.kind !== "detail") return invalidResponse();
      const detail = result.found
        ? { found: true as const, data: readProjectDetailsData(result.data) }
        : { found: false as const, data: null };
      return { kind: "result", correlationId: context.correlationId, detail };
    } catch (error) {
      const failure = dispatched && signal?.aborted ? new BffFault("REQUEST_CANCELLED", "unknown") :
        dispatched && error instanceof BffFault ? new BffFault(error.code, "unknown") : error;
      return { kind: "error", ...toSafeBffError(failure, context) };
    }
  };
}
