import "server-only";
import type { BffErrorCode } from "../../contracts/bff/errors.ts";
import type { RequestContext } from "../http/context.ts";
import { toSafeBffError } from "../http/errors.ts";

export const publicProjectHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

const statuses: Record<BffErrorCode, number> = {
  CONFIGURATION_INVALID: 503, INTEGRATION_DISABLED: 404, REQUEST_INVALID: 400, REQUEST_CANCELLED: 408,
  SESSION_REQUIRED: 401, SESSION_EXPIRED: 401, ACCESS_DENIED: 403,
  UPSTREAM_TIMEOUT: 504, UPSTREAM_UNAVAILABLE: 503, UPSTREAM_HTTP_ERROR: 502,
  UPSTREAM_REDIRECT_BLOCKED: 502, UPSTREAM_RESPONSE_INVALID: 502, UPSTREAM_RESPONSE_TOO_LARGE: 502,
  MCP_PROTOCOL_ERROR: 502, MCP_TOOL_ERROR: 502, CONVERSATION_UNAVAILABLE: 404, CAPACITY_EXCEEDED: 429,
  PUBLIC_PROJECT_NOT_FOUND: 404, PUBLIC_CAREER_RECORD_NOT_FOUND: 404, PUBLIC_LEARNING_RECORD_NOT_FOUND: 404,
  PUBLIC_SOURCE_NOT_FOUND: 404, PUBLIC_DOCUMENT_NOT_FOUND: 404, INTERNAL_ERROR: 500,
};

export function publicProjectError(error: unknown, context: RequestContext) {
  const safe = toSafeBffError(error, context);
  return Response.json(safe, { headers: publicProjectHeaders, status: statuses[safe.code] });
}
