import { isPublicCareerArea } from "../../../../../../contracts/bff/public-career.ts";
import { isPublicCareerDevEnabled, readServerConfig } from "../../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../../server/http/context.ts";
import { BffFault } from "../../../../../../server/http/errors.ts";
import { getPublicCareer } from "../../../../../../server/knowledge/public-career.ts";
import { parsePublicCareerRequest } from "../../../../../../server/knowledge/public-career-query.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../../server/knowledge/public-project-response.ts";

type RouteContext = { params: Promise<{ area: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const context = createRequestContext();
  try {
    const { area } = await params;
    if (!isPublicCareerDevEnabled() || !isPublicCareerArea(area)) throw new BffFault("INTEGRATION_DISABLED");
    const input = parsePublicCareerRequest(new URL(request.url));
    const result = await getPublicCareer(readServerConfig(), area, input, context, { signal: request.signal });
    return Response.json(result, { headers });
  } catch (error) {
    return publicProjectError(error, context);
  }
}

export async function HEAD(_request: Request, { params }: RouteContext) {
  const available = isPublicCareerDevEnabled() && isPublicCareerArea((await params).area);
  return new Response(null, { status: available ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
