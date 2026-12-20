import type { McpCatalogTool } from "./mcp-catalog.ts";

export const mcpArgumentMaxLength = 200;
export const durationAreas: readonly string[] = ["software-development", "engineering"];

export type McpArgumentIssue =
  | { code: "object" }
  | { code: "unexpected" }
  | { code: "required" | "text" | "length" | "characters" | "choice" | "area"; field: string };

type ToolInput = Pick<McpCatalogTool, "name" | "inputSchema">;

export function validateMcpArguments({ name, inputSchema }: ToolInput, input: unknown): McpArgumentIssue[] {
  if (!input || typeof input !== "object" || Array.isArray(input)) return [{ code: "object" }];
  const args = input as Record<string, unknown>;
  const properties = inputSchema.properties ?? {};
  const issues: McpArgumentIssue[] = [];
  // The BFF accepts only declared keys, even when additionalProperties is omitted.
  if (Object.keys(args).some(key => !Object.hasOwn(properties, key))) issues.push({ code: "unexpected" });

  for (const [field, property] of Object.entries(properties)) {
    if (!Object.hasOwn(args, field)) {
      if (inputSchema.required?.includes(field)) issues.push({ code: "required", field });
      continue;
    }
    const value = args[field];
    if (typeof value !== "string") issues.push({ code: "text", field });
    else if (!value.trim()) issues.push({ code: "required", field });
    else if (value.length > mcpArgumentMaxLength) issues.push({ code: "length", field });
    // Disallow control characters and unpaired UTF-16 surrogates.
    else if (/[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(value)) issues.push({ code: "characters", field });
    else if (property.enum && !property.enum.includes(value)) issues.push({ code: "choice", field });
    // The Java description specifies these values without declaring a wire enum.
    else if (name === "calculateExperienceDuration" && field === "area" &&
        !durationAreas.includes(value)) issues.push({ code: "area", field });
  }
  return issues;
}
