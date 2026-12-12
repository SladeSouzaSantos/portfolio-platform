// Exemplos de interface. Nomes do briefing; parâmetros e resultados não verificados no servidor.
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };
export type ToolName = "listProjects" | "listSkills" | "findProjectsByTechnology" | "findExperiencesByTechnology" | "getSkillEvidence" | "getExperienceDetails" | "findEducationsByStatus" | "countCompletedCourses" | "getCompletedCourseStatistics" | "calculateExperienceDuration";
export interface DemoField {
  name: string; label: string; description: string; type: "string" | "integer";
  required?: boolean; enum?: string[]; minimum?: number; maximum?: number; format?: "date";
}
export interface DemoTool { name: ToolName; domain: string; description: string; fields: DemoField[]; example: JsonObject }
const technology: DemoField = { name: "technology", label: "Tecnologia", description: "Nome da tecnologia usada nos dados ilustrativos.", type: "string", required: true };
const limit: DemoField = { name: "limit", label: "Limite de itens", description: "Limite apenas deste exemplo: de 1 a 10 itens.", type: "integer", minimum: 1, maximum: 10 };
export const demoTools: readonly DemoTool[] = [
  { name: "findProjectsByTechnology", domain: "Projetos", description: "Encontre projetos por tecnologia e inspecione suas referências.", fields: [technology, limit], example: { technology: "Java", limit: 3 } },
  { name: "listProjects", domain: "Projetos", description: "Consulte uma coleção de projetos e suas tecnologias.", fields: [limit], example: { limit: 3 } },
  { name: "listSkills", domain: "Competências", description: "Explore competências organizadas por categoria.", fields: [{ name: "category", label: "Categoria", description: "Categoria ilustrativa da competência.", type: "string", enum: ["development", "architecture"] }], example: {} },
  { name: "findExperiencesByTechnology", domain: "Experiências", description: "Localize experiências relacionadas a uma tecnologia.", fields: [technology], example: { technology: "Java" } },
  { name: "getSkillEvidence", domain: "Competências", description: "Examine evidências associadas a uma competência.", fields: [{ name: "skill", label: "Competência", description: "Experimente Java ou TypeScript nos exemplos locais.", type: "string", required: true }], example: { skill: "Java" } },
  { name: "getExperienceDetails", domain: "Experiências", description: "Inspecione os detalhes de uma experiência identificada.", fields: [{ name: "experienceId", label: "ID da experiência", description: "Identificador ilustrativo: exp-demo-01.", type: "string", required: true }], example: { experienceId: "exp-demo-01" } },
  { name: "findEducationsByStatus", domain: "Formação", description: "Filtre formações por situação de conclusão.", fields: [{ name: "status", label: "Situação", description: "Valores definidos exclusivamente para esta demonstração.", type: "string", enum: ["completed", "in_progress"], required: true }], example: { status: "completed" } },
  { name: "countCompletedCourses", domain: "Formação", description: "Consulte a quantidade de cursos concluídos no conjunto de exemplo.", fields: [], example: {} },
  { name: "getCompletedCourseStatistics", domain: "Formação", description: "Inspecione a distribuição dos cursos ilustrativos concluídos.", fields: [], example: {} },
  { name: "calculateExperienceDuration", domain: "Experiências", description: "Calcule o intervalo em dias entre duas datas de exemplo.", fields: [{ name: "startDate", label: "Data inicial", description: "Data de calendário no formato AAAA-MM-DD.", type: "string", format: "date", required: true }, { name: "endDate", label: "Data final", description: "Deve ser igual ou posterior à data inicial.", type: "string", format: "date", required: true }], example: { startDate: "2022-01-01", endDate: "2024-01-01" } },
];
export const demoProjects = [
  { id: "project-demo-01", name: "Catálogo de conhecimento · exemplo", description: "Serviço ilustrativo de consulta a registros de portfólio.", technologies: ["Java", "Quarkus"], status: "completed" },
  { id: "project-demo-02", name: "Console de ferramentas · exemplo", description: "Interface ilustrativa para inspeção de ferramentas.", technologies: ["TypeScript", "React"], status: "in_progress" },
  { id: "project-demo-03", name: "Integração de dados · exemplo", description: "Projeto ilustrativo de organização de dados estruturados.", technologies: ["Java", "SQL"], status: "completed" },
];
export const demoExperiences = [{ id: "exp-demo-01", role: "Desenvolvimento de software · exemplo", organization: "Organização fictícia", technologies: ["Java", "TypeScript"], description: "Registro criado somente para demonstrar a interface; não descreve experiência profissional real." }];
export type Scenario = "success" | "empty" | "tool-error" | "transport-error" | "protocol-error" | "timeout" | "not-found" | "unknown" | "truncated" | "unsupported";
export const scenarioLabels: Record<Scenario, string> = { success: "Resultado do exemplo", empty: "Resultado vazio válido", "tool-error": "Erro da ferramenta", "transport-error": "Falha de transporte", "protocol-error": "Erro de protocolo", timeout: "Tempo limite excedido", "not-found": "Ferramenta não encontrada", unknown: "Resultado desconhecido", truncated: "Visualização limitada", unsupported: "Formato não suportado" };
export type CatalogState = "ready" | "empty" | "loading" | "error" | "stale";
export const catalogLabels: Record<CatalogState, string> = { ready: "Exemplos disponíveis", empty: "Catálogo vazio · prévia", loading: "Descoberta em andamento · prévia", error: "Falha de descoberta · prévia", stale: "Catálogo desatualizado · prévia" };
export type ConnectionState = "disconnected" | "connecting" | "initializing" | "connected" | "incompatible" | "error";
export const connectionLabels: Record<ConnectionState, string> = { disconnected: "Desconectado", connecting: "Conectando", initializing: "Inicializando", connected: "Sessão negociada", incompatible: "Protocolo incompatível", error: "Falha de conexão" };
export interface ExecutionRecord { id: string; tool: ToolName; request: string; scenario: Scenario; status: Exclude<Scenario, "success"> | "success"; data: JsonValue | undefined; createdAt: string; duration: number; environment: "demo-local" }
