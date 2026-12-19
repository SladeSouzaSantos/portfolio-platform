import "server-only";
import type { McpCatalog } from "../../contracts/bff/mcp-catalog.ts";
import { isServerConfig, type ServerConfig } from "../config/environment.ts";
import type { requestUpstream } from "../http/client.ts";
import { createRequestContext } from "../http/context.ts";
import { BffFault, toSafeBffError } from "../http/errors.ts";
import { discoverMcpCatalog } from "./adapter.ts";

type Denial = "INTEGRATION_DISABLED" | "SESSION_REQUIRED" | "SESSION_EXPIRED" | "ACCESS_DENIED";
type CatalogAccess = {
  // Dados resolvidos no store pelo servidor, após verificação da identidade.
  readonly sessionKey: string;
  readonly issuer: string;
  readonly subject: string;
  readonly capabilities: readonly string[];
  readonly expiresAt: number;
  readonly config: ServerConfig;
  readonly transport: typeof requestUpstream;
};
type ResolveAccess = (request: Request) => Denial | CatalogAccess | Promise<Denial | CatalogAccess>;

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const status = {
  INTEGRATION_DISABLED: 404, SESSION_REQUIRED: 401, SESSION_EXPIRED: 401, ACCESS_DENIED: 403,
  REQUEST_INVALID: 400, REQUEST_CANCELLED: 408, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_TIMEOUT: 504,
  UPSTREAM_HTTP_ERROR: 502, UPSTREAM_REDIRECT_BLOCKED: 502, UPSTREAM_RESPONSE_INVALID: 502,
  UPSTREAM_RESPONSE_TOO_LARGE: 502, MCP_PROTOCOL_ERROR: 502,
} as const;

export function createMcpCatalogHandler(resolveAccess: ResolveAccess = () => "INTEGRATION_DISABLED") {
  async function authorize(request: Request) {
    const access = await resolveAccess(request);
    if (typeof access === "string") throw new BffFault(access);
    if (!access.sessionKey || !access.issuer || !access.subject) throw new BffFault("SESSION_REQUIRED");
    if (!Number.isSafeInteger(access.expiresAt) || access.expiresAt <= Date.now()) {
      throw new BffFault("SESSION_EXPIRED");
    }
    if (!Array.isArray(access.capabilities) || !access.capabilities.includes("mcp.discover")) {
      throw new BffFault("ACCESS_DENIED");
    }
    if (!isServerConfig(access.config) || access.config.environment !== "test" ||
        !access.config.upstreams.mcp.startsWith("https://") || process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") {
      throw new BffFault("INTEGRATION_DISABLED");
    }
    if (request.signal.aborted) throw new BffFault("REQUEST_CANCELLED");
    return access;
  }

  return async function GET(request: Request) {
    const context = createRequestContext();
    const responseHeaders = { ...headers, "X-Correlation-ID": context.correlationId };
    if (request.method !== "GET") {
      return new Response(null, { status: 405, headers: { ...responseHeaders, Allow: "GET" } });
    }
    try {
      const url = new URL(request.url);
      const origin = request.headers.get("Origin");
      const site = request.headers.get("Sec-Fetch-Site");
      if (url.search) throw new BffFault("REQUEST_INVALID");
      if ((origin && origin !== url.origin) || site === "cross-site" || site === "same-site") throw new BffFault("ACCESS_DENIED");

      const access = await authorize(request);
      async function revalidate() {
        const current = await authorize(request);
        if (current.sessionKey !== access.sessionKey || current.issuer !== access.issuer ||
            current.subject !== access.subject || access.expiresAt <= Date.now()) {
          throw new BffFault("SESSION_EXPIRED");
        }
        if (current.config.upstreams.mcp !== access.config.upstreams.mcp) throw new BffFault("ACCESS_DENIED");
        return current;
      }
      const listing = await discoverMcpCatalog(access.config, context, {
        signal: request.signal,
        async transport(config, operation, context, signal) {
          if (operation.operation !== "mcp.discover" && operation.operation !== "mcp.list") throw new BffFault("ACCESS_DENIED");
          const current = operation.operation === "mcp.list" ? await revalidate() : access;
          return current.transport(config, operation, context, signal);
        },
      });
      const current = await revalidate();
      const body: McpCatalog = { ...listing, expiresAt: Math.min(access.expiresAt, current.expiresAt) };
      return Response.json(body, { headers: responseHeaders });
    } catch (error) {
      const safe = toSafeBffError(error, context);
      const code = safe.code;
      return Response.json(safe, {
        headers: responseHeaders,
        status: Object.hasOwn(status, code) ? status[code as keyof typeof status] : 500,
      });
    }
  };
}
