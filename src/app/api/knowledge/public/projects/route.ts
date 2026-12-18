import { isPublicProjectsDevEnabled, readServerConfig } from "../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../server/http/context.ts";
import { BffFault, toSafeBffError } from "../../../../../server/http/errors.ts";
import { listPublicKnowledgeProjects } from "../../../../../server/knowledge/public-projects.ts";
import type { BffErrorCode } from "../../../../../contracts/bff/errors.ts";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

const statusByCode: Record<BffErrorCode, number> = {
  CONFIGURATION_INVALID: 503, INTEGRATION_DISABLED: 404,
  REQUEST_INVALID: 400, REQUEST_CANCELLED: 408,
  UPSTREAM_TIMEOUT: 504, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_HTTP_ERROR: 502,
  UPSTREAM_REDIRECT_BLOCKED: 502, UPSTREAM_RESPONSE_INVALID: 502, UPSTREAM_RESPONSE_TOO_LARGE: 502,
  MCP_PROTOCOL_ERROR: 502, MCP_TOOL_ERROR: 502, CONVERSATION_UNAVAILABLE: 404, CAPACITY_EXCEEDED: 429,
  INTERNAL_ERROR: 500,
};

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const context = createRequestContext();
  try {
    if (!isPublicProjectsDevEnabled()) throw new BffFault("INTEGRATION_DISABLED");
    const query: { page?: number; size?: number } = {};
    if (search.length > 64) throw new BffFault("REQUEST_INVALID");
    for (const [key, value] of searchParams) {
      if ((key !== "page" && key !== "size") || Object.hasOwn(query, key) || !/^[1-9]\d{0,4}$/.test(value)) {
        throw new BffFault("REQUEST_INVALID");
      }
      query[key] = Number(value);
    }
    const page = await listPublicKnowledgeProjects(readServerConfig(), query, context, { signal: request.signal });
    return Response.json(page, { headers });
  } catch (error) {
    const safe = toSafeBffError(error, context);
    return Response.json(safe, { headers, status: statusByCode[safe.code] });
  }
}

// Evita que o fallback HEAD do Next execute a leitura autorizada para GET.
export function HEAD() {
  return new Response(null, { status: isPublicProjectsDevEnabled() ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
