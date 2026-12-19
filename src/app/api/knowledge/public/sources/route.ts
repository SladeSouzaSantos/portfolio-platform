import { isPublicSourcesDevEnabled, readServerConfig } from "../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../server/http/context.ts";
import { BffFault } from "../../../../../server/http/errors.ts";
import { getPublicSource } from "../../../../../server/knowledge/public-sources.ts";
import { parsePublicCareerRequest } from "../../../../../server/knowledge/public-career-query.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../server/knowledge/public-project-response.ts";

export async function GET(request: Request) {
  const context = createRequestContext();
  try {
    if (!isPublicSourcesDevEnabled()) throw new BffFault("INTEGRATION_DISABLED");
    const input = parsePublicCareerRequest(new URL(request.url));
    return Response.json(await getPublicSource(readServerConfig(), input, context, { signal: request.signal }), { headers });
  } catch (error) {
    return publicProjectError(error, context);
  }
}

export function HEAD() {
  return new Response(null, { status: isPublicSourcesDevEnabled() ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
