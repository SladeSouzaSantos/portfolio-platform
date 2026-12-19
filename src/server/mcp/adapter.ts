import "server-only";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import { requestUpstream } from "../http/client.ts";
import type { RequestContext } from "../http/context.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, isRecord } from "../http/payload.ts";
import { mcpIds, mcpResult, mcpVersion } from "./protocol.ts";
import { readToolResult } from "./results.ts";
import { readToolCall, readToolCatalog, type ToolName } from "./tools.ts";

export async function discoverMcpCatalog(
  config: ServerConfig,
  context: RequestContext,
  { signal, transport = requestUpstream, requireComplete = false }: {
    signal?: AbortSignal;
    transport?: typeof requestUpstream;
    requireComplete?: boolean;
  } = {},
) {
  if (!isServerConfig(config)) throw new BffFault("CONFIGURATION_INVALID");
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
  const expiresAt = performance.now() + config.deadlines.discovery;
  const deadline = AbortSignal.timeout(config.deadlines.discovery);
  const discoverySignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  function checkDiscoveryDeadline() {
    if (discoverySignal.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
    if (performance.now() >= expiresAt) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
  }
  let tools;
  try {
    const discovery = await transport(config, { operation: "mcp.discover" }, context, discoverySignal);
    checkDiscoveryDeadline();
    if (discovery.status !== 200) return invalidResponse();
    const info = mcpResult(discovery.body, mcpIds["server/discover"]);
    if (!Array.isArray(info.supportedVersions) || !info.supportedVersions.includes(mcpVersion) ||
        !info.supportedVersions.every(version => typeof version === "string") ||
        !isRecord(info.capabilities) || !isRecord(info.capabilities.tools)) {
      throw new BffFault("MCP_PROTOCOL_ERROR", "unknown");
    }
    checkDiscoveryDeadline();
    const listing = await transport(config, { operation: "mcp.list" }, context, discoverySignal);
    checkDiscoveryDeadline();
    if (listing.status !== 200) return invalidResponse();
    tools = readToolCatalog(mcpResult(listing.body, mcpIds["tools/list"]), requireComplete);
    checkDiscoveryDeadline();
  } catch (error) {
    if (deadline.aborted && discoverySignal.reason === deadline.reason) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
    throw error;
  }
  return { version: mcpVersion, tools };
}

/** O transporte padrão mantém a operação bloqueada enquanto a autorização estiver pendente. */
export async function discoverMcp(
  config: ServerConfig,
  context: RequestContext,
  { signal, transport = requestUpstream, allowedTools = [] }: {
    signal?: AbortSignal;
    transport?: typeof requestUpstream;
    /** Capacidades decididas no servidor. Descoberta não concede execução. */
    allowedTools?: readonly ToolName[];
  } = {},
) {
  const permitted = new Set(allowedTools);
  const catalog = await discoverMcpCatalog(config, context, { signal, transport, requireComplete: true });
  return {
    ...catalog,
    async execute(name: unknown, args: unknown, request: RequestContext, signal?: AbortSignal) {
      const tool = readToolCall(name, args);
      if (!permitted.has(tool.name)) throw new BffFault("INTEGRATION_DISABLED");
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      const expiresAt = performance.now() + config.deadlines.execution;
      const response = await transport(config, { operation: "mcp.call", tool: tool.name, arguments: tool.arguments }, request, signal);
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED", "unknown");
      if (response.status !== 200) return invalidResponse();
      const result = readToolResult(tool.name, tool.arguments, mcpResult(response.body, mcpIds["tools/call"]));
      if (performance.now() >= expiresAt) throw new BffFault("UPSTREAM_TIMEOUT", "unknown");
      return result;
    },
  };
}
