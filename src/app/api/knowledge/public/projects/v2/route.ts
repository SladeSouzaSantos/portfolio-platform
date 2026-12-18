import { isPublicProjectDetailsDevEnabled, readServerConfig } from "../../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../../server/http/context.ts";
import { BffFault } from "../../../../../../server/http/errors.ts";
import { parsePublicProjectRequest } from "../../../../../../server/knowledge/project-details-query.ts";
import { getPublicProjectDetails, listPublicProjectDetails } from "../../../../../../server/knowledge/public-project-details.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../../server/knowledge/public-project-response.ts";

export async function GET(request: Request) {
  const context = createRequestContext();
  try {
    if (!isPublicProjectDetailsDevEnabled()) throw new BffFault("INTEGRATION_DISABLED");
    const input = parsePublicProjectRequest(new URL(request.url));
    const config = readServerConfig();
    const options = { signal: request.signal };
    const result = "id" in input
      ? await getPublicProjectDetails(config, input.id, context, options)
      : await listPublicProjectDetails(config, input.query, context, options);
    return Response.json(result, { headers });
  } catch (error) {
    return publicProjectError(error, context);
  }
}

export function HEAD() {
  return new Response(null, { status: isPublicProjectDetailsDevEnabled() ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
