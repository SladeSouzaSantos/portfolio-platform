import { readServerConfig } from "../../src/server/config/environment.ts";
import { executeHttpRequest } from "../../src/server/http/transport.ts";
import { mcpVersion } from "../../src/server/mcp/protocol.ts";
import { createProjectDetailsTrial, projectDetailsTestCapability, type ProjectDetailsTestGrant } from "../../src/server/mcp/project-trial.ts";
import { mcpCatalogFixture } from "./mcp-catalog.ts";

export type Scenario = "valid" | "invalid" | "timeout" | "pending";
export const syntheticProject = {
  id: "sample", title: "Projeto sintético", category: "PERSONAL", technologies: ["Java"],
  visibility: "PRIVATE", description: "Descrição sintética", sourceType: "project",
  role: null, repositoryUrl: null, demoUrl: null, sourceUrl: null,
};

export function syntheticGrant(): ProjectDetailsTestGrant {
  return {
    sessionKey: "synthetic-session", subject: "synthetic-actor", expiresAt: Date.now() + 60_000,
    capabilities: [projectDetailsTestCapability], projectIds: ["sample", "missing", "slow", "invalid", "timeout"],
  };
}

export function makeTrialFixture(options: {
  environment?: "test" | "dev";
  resolve?: () => ProjectDetailsTestGrant | undefined;
  scenario?: Scenario;
  onCall?: (signal: AbortSignal | null | undefined) => void;
} = {}) {
  const config = readServerConfig({
    BFF_ENV: options.environment ?? "test",
    MCP_SERVER_URL: "https://127.0.0.1:19083/mcp",
    KNOWLEDGE_SERVICE_BASE_URL: "https://127.0.0.1:19084",
    PORTFOLIO_AI_BASE_URL: "https://127.0.0.1:19081",
    BFF_EXECUTION_TIMEOUT_MS: options.scenario === "pending" ? "5000" : "250",
  });
  const requests: { correlationId: string | null; method: string; params: unknown }[] = [];
  const grant = syntheticGrant();
  const run = createProjectDetailsTrial(config, options.resolve ?? (() => grant),
    (cfg, operation, context, signal) => executeHttpRequest(cfg, operation, context, async (url, init) => {
      if (url !== "https://127.0.0.1:19083/mcp") throw Error("Unexpected fixture destination");
      const { id, method, params } = JSON.parse(String(init.body));
      requests.push({ correlationId: new Headers(init.headers).get("X-Correlation-ID"), method, params });
      const reply = (result: unknown) => Response.json({ jsonrpc: "2.0", id, result });
      if (method === "server/discover") return reply({ supportedVersions: [mcpVersion], capabilities: { tools: {} } });
      if (method === "tools/list") return reply({ tools: mcpCatalogFixture });
      if (method !== "tools/call" || params.name !== "getProjectDetails") throw Error("Unexpected fixture operation");
      options.onCall?.(init.signal);
      if (options.scenario === "timeout" || options.scenario === "pending") {
        return new Promise((_, reject) => {
          if (init.signal?.aborted) reject(init.signal.reason);
          else init.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        });
      }
      const found = params.arguments.id !== "missing";
      const data = !found ? null : options.scenario === "invalid" ? { ...syntheticProject, id: "different" } : syntheticProject;
      return reply({ isError: false, content: [{ type: "text", text: JSON.stringify({
        found, data, message: "raw-upstream-fixture-message",
      }) }] });
    }, signal));
  return { run, requests };
}
