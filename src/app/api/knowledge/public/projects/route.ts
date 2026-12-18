import { isPublicProjectsDevEnabled, readServerConfig } from "../../../../../server/config/environment.ts";
import { createRequestContext } from "../../../../../server/http/context.ts";
import { BffFault } from "../../../../../server/http/errors.ts";
import { listPublicKnowledgeProjects } from "../../../../../server/knowledge/public-projects.ts";
import { publicProjectError, publicProjectHeaders as headers } from "../../../../../server/knowledge/public-project-response.ts";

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
    return publicProjectError(error, context);
  }
}

// Evita que o fallback HEAD do Next execute a leitura autorizada para GET.
export function HEAD() {
  return new Response(null, { status: isPublicProjectsDevEnabled() ? 405 : 404, headers: { ...headers, Allow: "GET" } });
}
