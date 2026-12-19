import "server-only";
import type { McpCatalogTool } from "../../contracts/bff/mcp-catalog.ts";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, isRecord } from "../http/payload.ts";

export const projectCategories = ["PERSONAL", "PROFESSIONAL", "STUDY", "CONTRIBUTION", "UNKNOWN"] as const;
export const educationStatuses = ["COMPLETED", "IN_PROGRESS", "PENDING_COMPLETION", "INTERRUPTED", "UNKNOWN", "PLANNED", "ABANDONED"] as const;
export const durationAreas = ["software-development", "engineering"] as const;

type Argument = { readonly key: string; readonly values?: readonly string[]; readonly wireEnum?: true };
const tools = {
  listProjects: null,
  findProjectsByTechnology: { key: "technology" },
  findProjectsByCategory: { key: "category", values: projectCategories, wireEnum: true },
  getProjectDetails: { key: "id" },
  listExperiences: null,
  getExperienceDetails: { key: "id" },
  findExperiencesByTechnology: { key: "technology" },
  calculateExperienceDuration: { key: "area", values: durationAreas },
  listEducations: null,
  findEducationsByStatus: { key: "status", values: educationStatuses, wireEnum: true },
  getEducationDetails: { key: "id" },
  listCourseTracks: null,
  listCompletedCourses: { key: "trackId" },
  countCompletedCourses: null,
  getCompletedCourseStatistics: null,
  listSkills: null,
  getSkillEvidence: { key: "skill" },
} as const satisfies Record<string, Argument | null>;

export type ToolName = keyof typeof tools;
export const toolNames = Object.freeze(Object.keys(tools) as ToolName[]);
function isToolName(name: unknown): name is ToolName {
  return typeof name === "string" && Object.hasOwn(tools, name);
}

export function readToolCall(name: unknown, args: unknown) {
  if (!isToolName(name) || !isRecord(args)) throw new BffFault("REQUEST_INVALID");
  const argument: Argument | null = tools[name];
  if (argument === null) {
    if (Object.keys(args).length !== 0) throw new BffFault("REQUEST_INVALID");
    return { name, arguments: {} };
  }
  const value = args[argument.key];
  if (Object.keys(args).length !== 1 || !Object.hasOwn(args, argument.key) ||
      typeof value !== "string" || !value.trim() || value.length > 200 ||
      /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(value) || (argument.values && !argument.values.includes(value))) {
    throw new BffFault("REQUEST_INVALID");
  }
  return { name, arguments: { [argument.key]: value } };
}

function readDefinition(value: unknown): McpCatalogTool {
  if (!isRecord(value) || !isToolName(value.name) || typeof value.description !== "string" ||
      !value.description.trim() || value.description.length > 2048 || !isRecord(value.inputSchema) ||
      Object.keys(value).some(key => !["name", "description", "inputSchema"].includes(key))) return invalidResponse();
  const { name, description, inputSchema } = value;
  const argument: Argument | null = tools[name];
  const { properties = {}, required = [] } = inputSchema;
  if (inputSchema.type !== "object" || !isRecord(properties) || !Array.isArray(required) ||
      Object.keys(inputSchema).some(key => !["type", "properties", "required", "additionalProperties"].includes(key)) ||
      (inputSchema.additionalProperties !== undefined && typeof inputSchema.additionalProperties !== "boolean") ||
      Object.keys(properties).length !== (argument ? 1 : 0) || required.length !== (argument ? 1 : 0)) return invalidResponse();
  const fields = argument ? {
    [argument.key]: readProperty(properties[argument.key], required[0], argument),
  } : {};
  return {
    name, description,
    inputSchema: {
      type: "object",
      ...(inputSchema.properties === undefined ? {} : { properties: fields }),
      ...(inputSchema.required === undefined ? {} : { required: argument ? [argument.key] : [] }),
      ...(inputSchema.additionalProperties === undefined ? {} : { additionalProperties: inputSchema.additionalProperties }),
    },
  };
}

function readProperty(value: unknown, required: unknown, argument: Argument) {
  if (required !== argument.key || !isRecord(value) || value.type !== "string" ||
      Object.keys(value).some(key => !["type", "description", "enum"].includes(key)) ||
      (value.description !== undefined && (typeof value.description !== "string" || value.description.length > 2048))) {
    return invalidResponse();
  }
  const expected = argument.wireEnum ? argument.values : undefined;
  const enumValues = value.enum;
  if (expected
    ? !Array.isArray(enumValues) || enumValues.length !== expected.length || !expected.every(item => enumValues.includes(item))
    : enumValues !== undefined) return invalidResponse();
  return { type: "string" as const, ...(value.description === undefined ? {} : { description: value.description }),
    ...(expected ? { enum: (enumValues as string[]).slice() } : {}) };
}

export function readToolCatalog(result: Record<string, unknown>, requireComplete: boolean): readonly McpCatalogTool[] {
  if (Object.hasOwn(result, "nextCursor") || !Array.isArray(result.tools) || result.tools.length > toolNames.length ||
      (requireComplete && result.tools.length !== toolNames.length)) {
    return invalidResponse();
  }
  const definitions = result.tools.map(readDefinition);
  if (new Set(definitions.map(tool => tool.name)).size !== definitions.length) return invalidResponse();
  return definitions;
}
