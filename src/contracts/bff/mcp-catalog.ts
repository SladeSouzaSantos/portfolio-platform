export const mcpCatalogPath = "/api/mcp/catalog";

export type McpInputSchema = {
  type: "object";
  properties?: Record<string, { type: "string"; description?: string; enum?: string[] }>;
  required?: string[];
  additionalProperties?: boolean;
};

export type McpCatalogTool = {
  name: string;
  description: string;
  inputSchema: McpInputSchema;
};

export interface McpCatalog {
  version: string;
  tools: readonly McpCatalogTool[];
  expiresAt: number;
}
