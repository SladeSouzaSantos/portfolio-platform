import { createMcpCatalogHandler } from "../../../../server/mcp/catalog-handler.ts";

// I-03/I-06 precisam entregar a sessão revogável e o transporte protegido antes do opt-in.
export const GET = createMcpCatalogHandler();
export const HEAD = GET;
