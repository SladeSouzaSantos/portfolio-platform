import { isPublicLearningArea } from "../../../../../../contracts/bff/public-learning.ts";
import { isPublicLearningDevEnabled, readServerConfig } from "../../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../../server/http/context.ts";
import { BffFault } from "../../../../../../server/http/errors.ts";
import { getPublicLearning } from "../../../../../../server/knowledge/public-learning.ts";
import { parsePublicCareerRequest } from "../../../../../../server/knowledge/public-career-query.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../../server/knowledge/public-project-response.ts";

type RouteContext = { params: Promise<{ area: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const context = createRequestContext();
  try {
    const { area } = await params;
    if (!isPublicLearningDevEnabled() || !isPublicLearningArea(area)) throw new BffFault("INTEGRATION_DISABLED");
    const result = await getPublicLearning(readServerConfig(),area,parsePublicCareerRequest(new URL(request.url)),context,{ signal:request.signal });
    return Response.json(result,{ headers });
  } catch (error) {
    return publicProjectError(error,context);
  }
}

export async function HEAD(_request: Request, { params }: RouteContext) {
  const available = isPublicLearningDevEnabled() && isPublicLearningArea((await params).area);
  return new Response(null,{ status:available ? 405 : 404, headers:{ ...headers,Allow:"GET" } });
}
