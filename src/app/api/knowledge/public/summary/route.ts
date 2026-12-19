import { isPublicDashboardDevEnabled, readServerConfig } from "../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../server/http/context.ts";
import { BffFault } from "../../../../../server/http/errors.ts";
import { getPublicCatalogSummary } from "../../../../../server/knowledge/public-catalog-summary.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../server/knowledge/public-project-response.ts";

export async function GET(request: Request) {
  const context = createRequestContext();
  try {
    if (!isPublicDashboardDevEnabled()) throw new BffFault("INTEGRATION_DISABLED");
    if (new URL(request.url).search) throw new BffFault("REQUEST_INVALID");
    const summary = await getPublicCatalogSummary(readServerConfig(), context, { signal: request.signal });
    return Response.json(summary, { headers });
  } catch (error) {
    return publicProjectError(error, context);
  }
}

export function HEAD() {
  return new Response(null, { status: isPublicDashboardDevEnabled() ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
