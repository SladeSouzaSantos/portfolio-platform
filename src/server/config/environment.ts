import "server-only";
import { BffFault } from "../http/errors.ts";

export type BffEnvironment = "dev" | "test";
export type DeadlineKind = "catalog" | "administration" | "discovery" | "execution" | "chat";
export interface ServerConfig {
  readonly environment: BffEnvironment;
  readonly integrationEnabled: false;
  readonly publicProjectsDevEnabled: boolean;
  readonly publicProjectDetailsDevEnabled: boolean;
  readonly publicCareerDevEnabled: boolean;
  readonly publicLearningDevEnabled: boolean;
  readonly publicSourcesDevEnabled: boolean;
  readonly publicDocumentsDevEnabled: boolean;
  readonly publicDashboardDevEnabled: boolean;
  readonly upstreams: Readonly<{ knowledge: string; mcp: string; assistant: string }>;
  readonly deadlines: Readonly<Record<DeadlineKind, number>>;
  readonly limits: Readonly<{ requestBytes: number; responseBytes: number }>;
}

type EnvironmentValues = Readonly<Record<string, string | undefined>>;
const upstreamKeys = ["KNOWLEDGE_SERVICE_BASE_URL", "MCP_SERVER_URL", "PORTFOLIO_AI_BASE_URL"] as const;
const deadlineKeys: Record<DeadlineKind, string> = {
  catalog: "BFF_CATALOG_TIMEOUT_MS",
  administration: "BFF_ADMIN_TIMEOUT_MS",
  discovery: "BFF_DISCOVERY_TIMEOUT_MS",
  execution: "BFF_EXECUTION_TIMEOUT_MS",
  chat: "BFF_CHAT_TIMEOUT_MS",
};
const knownKeys = new Set([
  "BFF_ENV", "BFF_INTEGRATION_ENABLED", "BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED",
  "BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED", "BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED",
  "BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED",
  "BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED",
  "BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED",
  "BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED",
  "BFF_PUBLIC_CHAT_TEST_ENABLED", "BFF_PUBLIC_CHAT_TEST_ORIGIN", "BFF_PUBLIC_CHAT_TEST_TLS_DIRECTORY",
  ...upstreamKeys, ...Object.values(deadlineKeys),
  "BFF_HTTP_MAX_REQUEST_BYTES", "BFF_HTTP_MAX_RESPONSE_BYTES",
]);
const validatedConfigs = new WeakSet<ServerConfig>();

/** Só o objeto congelado e validado aqui pode fornecer destinos ao transporte. */
export function isServerConfig(value: ServerConfig): boolean {
  return validatedConfigs.has(value);
}

export function isPublicChatTestEnabled(env: EnvironmentValues = process.env): boolean {
  return env.BFF_ENV === "test" && env.BFF_PUBLIC_CHAT_TEST_ENABLED === "true";
}

export function isPublicProjectsDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED === "true";
}

export function isPublicProjectDetailsDevEnabled(env: EnvironmentValues = process.env): boolean {
  return isPublicProjectsDevEnabled(env) && env.BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED === "true";
}

export function isPublicCareerDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED === "true";
}

export function isPublicLearningDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED === "true";
}

export function isPublicSourcesDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED === "true";
}

export function isPublicDocumentsDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED === "true";
}

export function isPublicDashboardDevEnabled(env: EnvironmentValues = process.env): boolean {
  return env.NODE_ENV === "development" && env.BFF_ENV === "dev" &&
    env.BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED === "true";
}

export class ConfigurationError extends BffFault {
  readonly fields: readonly string[];
  constructor(fields: string[]) {
    super("CONFIGURATION_INVALID");
    // Só nomes conhecidos; nem valores rejeitados nem chaves arbitrárias do ambiente.
    this.fields = Object.freeze([...new Set(fields.filter(key => knownKeys.has(key)))]);
  }
}

function integer(env: EnvironmentValues, key: string, fallback: number, max: number): number {
  const raw = env[key];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(value) || value > max) throw new ConfigurationError([key]);
  return value;
}

function localDestination(raw: string | undefined, key: string, path: string): string {
  if (!raw || !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]):[1-9]\d{0,4}(\/mcp|\/)?$/i.test(raw)) {
    throw new ConfigurationError([key]);
  }
  try {
    const url = new URL(raw);
    if (!url.port || url.username || url.password || url.search || url.hash || url.pathname !== path) throw new Error();
    return url.origin + (path === "/" ? "" : path);
  } catch { throw new ConfigurationError([key]); }
}

/** Leitura explícita/lazy: importar o módulo ou executar next build não lê nem chama serviços. */
export function readServerConfig(env: EnvironmentValues = process.env): ServerConfig {
  if (env.BFF_ENV !== "dev" && env.BFF_ENV !== "test") throw new ConfigurationError(["BFF_ENV"]);
  if (env.BFF_INTEGRATION_ENABLED !== undefined && env.BFF_INTEGRATION_ENABLED !== "false") throw new ConfigurationError(["BFF_INTEGRATION_ENABLED"]);
  const enablePublicProjects = env.BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED;
  if (enablePublicProjects !== undefined && enablePublicProjects !== "false" && enablePublicProjects !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED"]);
  }
  const enableDetails = env.BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED;
  if (enableDetails !== undefined && enableDetails !== "false" && enableDetails !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED"]);
  }
  const enableCareer = env.BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED;
  if (enableCareer !== undefined && enableCareer !== "false" && enableCareer !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED"]);
  }
  const enableLearning = env.BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED;
  if (enableLearning !== undefined && enableLearning !== "false" && enableLearning !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED"]);
  }
  const enableSources = env.BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED;
  if (enableSources !== undefined && enableSources !== "false" && enableSources !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED"]);
  }
  const enableDocuments = env.BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED;
  if (enableDocuments !== undefined && enableDocuments !== "false" && enableDocuments !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED"]);
  }
  const enableDashboard = env.BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED;
  if (enableDashboard !== undefined && enableDashboard !== "false" && enableDashboard !== "true") {
    throw new ConfigurationError(["BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED"]);
  }
  for (const key of Object.keys(env)) {
    const normalized = key.toUpperCase();
    const publicKey = normalized.startsWith("NEXT_PUBLIC_") && normalized.slice("NEXT_PUBLIC_".length);
    if ((normalized.startsWith("BFF_") && !knownKeys.has(key)) ||
        (publicKey && (publicKey.startsWith("BFF_") || knownKeys.has(publicKey)))) {
      throw new ConfigurationError([]);
    }
  }
  const development = env.BFF_ENV === "dev";
  const upstreams = Object.freeze({
    knowledge: localDestination(env.KNOWLEDGE_SERVICE_BASE_URL ?? (development ? "http://127.0.0.1:8084" : undefined), upstreamKeys[0], "/"),
    mcp: !development && env.MCP_SERVER_URL === "https://mcp.test.portfolio.test:9444/mcp"
      ? env.MCP_SERVER_URL
      : localDestination(env.MCP_SERVER_URL ?? (development ? "http://127.0.0.1:8083/mcp" : undefined), upstreamKeys[1], "/mcp"),
    assistant: localDestination(env.PORTFOLIO_AI_BASE_URL ?? (development ? "http://127.0.0.1:8081" : undefined), upstreamKeys[2], "/"),
  });
  // Trocar apenas BFF_ENV no exemplo não pode apontar TEST para serviços de DEV.
  const ports = Object.values(upstreams).map(destination => new URL(destination).port);
  if (new Set(ports).size !== ports.length || (!development && ports.some(port => ["8084", "8083", "8081"].includes(port)))) {
    throw new ConfigurationError([...upstreamKeys]);
  }
  const publicProjectsDevEnabled = isPublicProjectsDevEnabled(env);
  const publicCareerDevEnabled = isPublicCareerDevEnabled(env);
  const publicLearningDevEnabled = isPublicLearningDevEnabled(env);
  const publicSourcesDevEnabled = isPublicSourcesDevEnabled(env);
  const publicDocumentsDevEnabled = isPublicDocumentsDevEnabled(env);
  const publicDashboardDevEnabled = isPublicDashboardDevEnabled(env);
  if ((publicProjectsDevEnabled || publicCareerDevEnabled || publicLearningDevEnabled || publicSourcesDevEnabled || publicDocumentsDevEnabled || publicDashboardDevEnabled) &&
      (!upstreams.knowledge.startsWith("https://") || env.NODE_TLS_REJECT_UNAUTHORIZED === "0")) {
    throw new ConfigurationError([upstreamKeys[0]]);
  }
  const deadline = (kind: DeadlineKind, fallback: number) => integer(env, deadlineKeys[kind], fallback, 300_000);
  const config: ServerConfig = Object.freeze({
    environment: env.BFF_ENV,
    integrationEnabled: false,
    publicProjectsDevEnabled,
    publicProjectDetailsDevEnabled: isPublicProjectDetailsDevEnabled(env),
    publicCareerDevEnabled,
    publicLearningDevEnabled,
    publicSourcesDevEnabled,
    publicDocumentsDevEnabled,
    publicDashboardDevEnabled,
    upstreams,
    deadlines: Object.freeze({
      catalog: deadline("catalog", 5_000),
      administration: deadline("administration", 10_000),
      discovery: deadline("discovery", 10_000),
      execution: deadline("execution", 35_000),
      chat: deadline("chat", 120_000),
    }),
    limits: Object.freeze({
      requestBytes: integer(env, "BFF_HTTP_MAX_REQUEST_BYTES", 16_384, 65_536),
      responseBytes: integer(env, "BFF_HTTP_MAX_RESPONSE_BYTES", 1_048_576, 8_388_608),
    }),
  });
  validatedConfigs.add(config);
  return config;
}
