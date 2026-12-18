import "server-only";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, isRecord, parseJson } from "../http/payload.ts";

export const mcpVersion = "2026-07-28";
export type McpMethod = "server/discover" | "tools/list" | "tools/call";
export const mcpIds = Object.freeze({ "server/discover": 1, "tools/list": 2, "tools/call": 3 });

export function mcpRequest(method: McpMethod, id: number, tool?: { name: string; arguments: Record<string, string> }) {
  return JSON.stringify({
    jsonrpc: "2.0", id, method,
    params: {
      ...tool,
      _meta: {
        "io.modelcontextprotocol/protocolVersion": mcpVersion,
        "io.modelcontextprotocol/clientInfo": { name: "portfolio-platform", version: "0.1.0" },
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    },
  });
}

export function mcpResult(body: string, id: number): Record<string, unknown> {
  const packet = parseJson(body);
  if (!isRecord(packet) || packet.jsonrpc !== "2.0" || packet.id !== id ||
      Object.hasOwn(packet, "method") || Object.hasOwn(packet, "result") === Object.hasOwn(packet, "error")) {
    return invalidResponse();
  }
  if (Object.hasOwn(packet, "error")) {
    const error = packet.error;
    if (!isRecord(error) || !Number.isSafeInteger(error.code) || typeof error.message !== "string") return invalidResponse();
    throw new BffFault("MCP_PROTOCOL_ERROR", "unknown");
  }
  if (!isRecord(packet.result) || Object.hasOwn(packet.result, "inputRequests")) return invalidResponse();
  return packet.result;
}
