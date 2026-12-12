import { demoProjects, demoExperiences, type DemoTool, type JsonObject, type JsonValue, type ToolName, type Scenario } from "@/data/mcp-console-demo";

export interface ParameterError { path: string; message: string }
export type Validation = { ok: true; value: JsonObject; errors: [] } | { ok: false; errors: ParameterError[]; syntax?: boolean };
export function validateParameters(tool: DemoTool, raw: string): Validation {
  const errors: ParameterError[] = [];
  if (raw.length > 12000) return { ok: false, errors: [{ path: "$", message: "Limite do editor demonstrativo: 12.000 caracteres. O rascunho foi preservado." }] };
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return { ok: false, syntax: true, errors: [{ path: "$", message: "Confira aspas, vírgulas e delimitadores do JSON." }] }; }
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, errors: [{ path: "$", message: "Os parâmetros deste exemplo devem formar um objeto JSON." }] };
  const object = value as JsonObject;
  for (const key of Object.keys(object)) if (!tool.fields.some(field => field.name === key)) errors.push({ path: `$.${key}`, message: "Campo não previsto no schema ilustrativo. O valor não foi descartado." });
  for (const field of tool.fields) {
    const path = `$.${field.name}`, item = object[field.name];
    if (!Object.hasOwn(object, field.name)) { if (field.required) errors.push({ path, message: "Campo obrigatório neste exemplo." }); continue; }
    if (field.type === "integer") {
      if (typeof item !== "number" || !Number.isInteger(item)) errors.push({ path, message: "Informe um número inteiro; null e texto não são convertidos automaticamente." });
      else if ((field.minimum !== undefined && item < field.minimum) || (field.maximum !== undefined && item > field.maximum)) errors.push({ path, message: `Informe um valor entre ${field.minimum} e ${field.maximum}, limites deste exemplo.` });
    } else if (typeof item !== "string") errors.push({ path, message: "Informe um texto; null, objetos e arrays não são aceitos neste campo." });
    else if (field.required && !item.trim()) errors.push({ path, message: "Preencha o campo obrigatório." });
    else if (field.enum && !field.enum.includes(item)) errors.push({ path, message: `Valores ilustrativos permitidos: ${field.enum.join(", ")}.` });
    else if (field.format === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(item) || !Number.isFinite(Date.parse(item)) || new Date(item).toISOString().slice(0, 10) !== item)) errors.push({ path, message: "Informe uma data de calendário válida no formato AAAA-MM-DD." });
  }
  if (tool.name === "calculateExperienceDuration" && !errors.length && String(object.endDate) < String(object.startDate)) errors.push({ path: "$.endDate", message: "A data final deve ser igual ou posterior à data inicial." });
  return errors.length ? { ok: false, errors } : { ok: true, value: object, errors: [] };
}
export function canUseForm(tool: DemoTool, raw: string): boolean {
  if (raw.length > 12000) return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
    const value = parsed as JsonObject;
    return Object.keys(value).every(key => {
    const field = tool.fields.find(field => field.name === key), item = value[key];
    if (!field) return false;
    if (field.type === "integer") return typeof item === "number" || item === "";
    if (typeof item !== "string") return false;
    if (field.enum && item !== "" && !field.enum.includes(item)) return false;
    if (field.format === "date" && item !== "" && (!/^\d{4}-\d{2}-\d{2}$/.test(item) || !Number.isFinite(Date.parse(item)) || new Date(item).toISOString().slice(0, 10) !== item)) return false;
    return true;
  }); } catch { return false; }
}
export function illustrativeSchema(tool: DemoTool): JsonObject {
  return { $comment: "Contrato ilustrativo, não verificado no servidor MCP.", type: "object", additionalProperties: false, properties: Object.fromEntries(tool.fields.map(field => [field.name, { type: field.type, title: field.label, description: field.description, ...(field.enum ? { enum: field.enum } : {}), ...(field.minimum !== undefined ? { minimum: field.minimum } : {}), ...(field.maximum !== undefined ? { maximum: field.maximum } : {}), ...(field.format ? { format: field.format } : {}) }])), required: tool.fields.filter(field => field.required).map(field => field.name) };
}
function runTool(name: ToolName, params: JsonObject): JsonValue {
  const query = String(params.technology ?? "").toLocaleLowerCase("pt-BR");
  switch (name) {
    case "listProjects": return demoProjects.slice(0, Number(params.limit ?? 3));
    case "findProjectsByTechnology": return demoProjects.filter(project => project.technologies.some(technology => technology.toLocaleLowerCase("pt-BR") === query)).slice(0, Number(params.limit ?? 3));
    case "findExperiencesByTechnology": return demoExperiences.filter(experience => experience.technologies.some(technology => technology.toLocaleLowerCase("pt-BR") === query));
    case "getExperienceDetails": return demoExperiences.find(experience => experience.id === params.experienceId) ?? null;
    case "listSkills": return [{ name: "Java", category: "development" }, { name: "TypeScript", category: "development" }, { name: "Arquitetura de software · exemplo", category: "architecture" }].filter(skill => params.category === undefined || skill.category === params.category);
    case "getSkillEvidence": return demoProjects.filter(project => project.technologies.some(technology => technology.toLocaleLowerCase("pt-BR") === String(params.skill).toLocaleLowerCase("pt-BR"))).map(project => ({ skill: params.skill, projectId: project.id, evidence: project.description }));
    case "findEducationsByStatus": return [{ id: "education-demo-01", title: "Formação em tecnologia · exemplo", status: "completed" }, { id: "education-demo-02", title: "Especialização · exemplo", status: "in_progress" }].filter(education => education.status === params.status);
    case "countCompletedCourses": return { count: 3, source: "Conjunto ilustrativo local" };
    case "getCompletedCourseStatistics": return { total: 3, byCategory: [{ category: "Desenvolvimento · exemplo", count: 2 }, { category: "Arquitetura · exemplo", count: 1 }], source: "Conjunto ilustrativo local" };
    case "calculateExperienceDuration": return { startDate: params.startDate, endDate: params.endDate, totalDays: (Date.parse(String(params.endDate)) - Date.parse(String(params.startDate))) / 86400000, method: "Diferença entre datas UTC; cálculo local ilustrativo" };
  }
}
export function executeDemo(name: ToolName, params: JsonObject, scenario: Scenario): { status: Scenario; data: JsonValue | undefined } {
  if (scenario === "empty") return { status: "empty", data: [] };
  if (scenario === "truncated") return { status: "truncated", data: { illustrative: true, visibleItems: demoProjects.slice(0, 2), shown: 2, totalInExample: 3 } };
  if (scenario === "unsupported") return { status: "unsupported", data: { illustrative: true, contentType: "example/unsupported", text: "Representação textual segura do exemplo; nenhum recurso externo foi carregado." } };
  if (scenario !== "success") return { status: scenario, data: scenario === "tool-error" ? { illustrative: true, isError: true, message: "Erro de domínio criado para demonstrar a interface." } : undefined };
  const data = runTool(name, params);
  return { status: data === null || (Array.isArray(data) && !data.length) ? "empty" : "success", data };
}
