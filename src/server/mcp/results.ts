import "server-only";
import { BffFault } from "../http/errors.ts";
import { invalidResponse, isRecord, parseJson } from "../http/payload.ts";
import { durationAreas } from "../../contracts/bff/mcp-arguments.ts";
import { educationStatuses, projectCategories, type ToolName } from "./tools.ts";

type Decoder<T> = (value: unknown) => T;
function text(value: unknown): string {
  return typeof value === "string" ? value : invalidResponse();
}
function nonblank(value: unknown): string {
  const parsed = text(value);
  return parsed.trim() ? parsed : invalidResponse();
}
function count(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : invalidResponse();
}
function nullable<T>(read: Decoder<T>): Decoder<T | null> {
  return value => value === null ? null : read(value);
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text) : invalidResponse();
}
function oneOf<const T extends string>(...values: T[]): Decoder<T> {
  return value => typeof value === "string" && values.includes(value as T) ? value as T : invalidResponse();
}
function date(pattern: RegExp): Decoder<string> {
  return value => typeof value === "string" && pattern.test(value) ? value : invalidResponse();
}
function fields<T extends Record<string, Decoder<unknown>>>(shape: T) {
  return (value: unknown) => {
    if (!isRecord(value) || Object.keys(value).length !== Object.keys(shape).length) return invalidResponse();
    return Object.fromEntries(Object.entries(shape).map(([key, read]) => {
      if (!Object.hasOwn(value, key)) return invalidResponse();
      return [key, read(value[key])];
    })) as { [K in keyof T]: ReturnType<T[K]> };
  };
}
function counts(value: unknown): Record<string, number> {
  if (!isRecord(value) || Object.keys(value).some(key => !key || key === "__proto__" || key === "constructor" || key === "prototype")) {
    return invalidResponse();
  }
  return Object.fromEntries(Object.entries(value).map(([key, number]) => [key, count(number)]));
}

const project = { id: nonblank, title: nonblank, category: oneOf(...projectCategories), technologies: strings,
  visibility: oneOf("PUBLIC", "PRIVATE", "THIRD_PARTY", "UNKNOWN") };
const experience = { id: nonblank, title: nonblank, role: nonblank, startDate: date(/^\d{4}-\d{2}$/),
  endDate: nullable(date(/^\d{4}-\d{2}$/)), currentAsOf: nullable(date(/^\d{4}-\d{2}-\d{2}$/)),
  status: oneOf("CURRENT_AS_OF", "FINISHED", "UNKNOWN") };
const education = { id: nonblank, title: nonblank, institution: nonblank, status: oneOf(...educationStatuses) };
const projects = fields(project);
const experiences = fields(experience);
const educations = fields(education);

const listResults: Partial<Record<ToolName, Decoder<unknown>>> = {
  listProjects: projects, findProjectsByTechnology: projects, findProjectsByCategory: projects,
  listExperiences: experiences, findExperiencesByTechnology: experiences,
  listEducations: educations, findEducationsByStatus: educations,
  listCourseTracks: fields({ id: nonblank, name: nonblank, focus: nonblank, completedCourses: count }),
  listCompletedCourses: fields({ id: nonblank, title: nonblank, provider: nonblank, status: oneOf("COMPLETED"),
    hours: nullable(count), verification: nonblank, skills: strings, evidenceVisibility: nonblank }),
};
export const readProjectDetailsData = fields({
  ...project, description: nonblank, sourceType: oneOf("project", "platform"), role: nullable(text),
  repositoryUrl: nullable(text), demoUrl: nullable(text), sourceUrl: nullable(text),
});
const detailResults: Partial<Record<ToolName, Decoder<unknown>>> = {
  getProjectDetails: readProjectDetailsData,
  getExperienceDetails: fields({ ...experience, description: nullable(text), areas: strings, technologies: strings,
    relatedProjectIds: strings, sourceUrl: nullable(text) }),
  getEducationDetails: fields({ ...education, issuer: nonblank,
    level: oneOf("TECHNICAL", "TECHNOLOGIST", "BACHELOR", "SPECIALIZATION", "TECHNICAL_SPECIALIZATION", "UNKNOWN", "MASTER", "DOCTORATE", "OTHER"),
    completedAt: nullable(text), awardedAt: nullable(text), expectedWindow: nullable(text), statusDetail: nullable(text),
    evidence: nonblank, competencies: strings, limitations: strings }),
  getSkillEvidence: fields({ skill: nonblank, professional: strings, projects: strings, education: strings, courseTracks: strings }),
};
const duration = fields({ area: oneOf(...durationAreas), calendarMonths: count, experienceIds: strings,
  limitation: text, years: count, months: count, formattedDuration: text });
const statistics = fields({ total: count, byProvider: counts, byTrack: counts, limitation: text });

export type ToolResult =
  | { kind: "list"; items: readonly unknown[] }
  | { kind: "detail"; found: false; data: null }
  | { kind: "detail"; found: true; data: unknown }
  | { kind: "value"; value: unknown };

export function readToolResult(name: ToolName, args: Record<string, string>, result: Record<string, unknown>): ToolResult {
  if ((result.resultType !== undefined && result.resultType !== "complete") ||
      (result.isError !== undefined && typeof result.isError !== "boolean")) return invalidResponse();
  if (result.isError === true) throw new BffFault("MCP_TOOL_ERROR", "unknown");
  if (!Array.isArray(result.content) || Object.hasOwn(result, "structuredContent")) return invalidResponse();
  const blocks = result.content.map(block => {
    if (!isRecord(block) || block.type !== "text") return invalidResponse();
    return text(block.text);
  });
  if (name === "listSkills") return { kind: "list", items: blocks.map(nonblank) };
  const readList = listResults[name];
  if (readList) return { kind: "list", items: blocks.map(block => readList(parseJson(block))) };
  if (blocks.length !== 1) return invalidResponse();
  if (name === "countCompletedCourses") {
    if (!/^(0|[1-9]\d*)$/.test(blocks[0])) return invalidResponse();
    return { kind: "value", value: count(Number(blocks[0])) };
  }
  const value = parseJson(blocks[0]);
  if (name === "calculateExperienceDuration") {
    const parsed = duration(value);
    if (parsed.area !== args.area || parsed.years !== Math.floor(parsed.calendarMonths / 12) ||
        parsed.months !== parsed.calendarMonths % 12) return invalidResponse();
    return { kind: "value", value: parsed };
  }
  if (name === "getCompletedCourseStatistics") return { kind: "value", value: statistics(value) };
  const readDetail = detailResults[name];
  if (!readDetail || !isRecord(value) || typeof value.found !== "boolean" ||
      typeof value.message !== "string" || !Object.hasOwn(value, "data") || Object.keys(value).length !== 3) return invalidResponse();
  if (!value.found) return value.data === null ? { kind: "detail", found: false, data: null } : invalidResponse();
  const parsed = readDetail(value.data);
  if (!isRecord(parsed)) return invalidResponse();
  if (name !== "getSkillEvidence" && parsed.id !== args.id.toLowerCase()) return invalidResponse();
  if (name === "getProjectDetails" && parsed.visibility !== "PUBLIC" &&
      (parsed.repositoryUrl !== null || parsed.sourceUrl !== null)) return invalidResponse();
  return { kind: "detail", found: true, data: parsed };
}
