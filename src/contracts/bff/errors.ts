/** Contrato público mínimo. Nunca recebe a mensagem ou os headers do upstream. */
export const bffErrorCodes = Object.freeze([
  "CONFIGURATION_INVALID",
  "INTEGRATION_DISABLED",
  "REQUEST_INVALID",
  "REQUEST_CANCELLED",
  "SESSION_REQUIRED",
  "SESSION_EXPIRED",
  "ACCESS_DENIED",
  "UPSTREAM_TIMEOUT",
  "UPSTREAM_UNAVAILABLE",
  "UPSTREAM_HTTP_ERROR",
  "UPSTREAM_REDIRECT_BLOCKED",
  "UPSTREAM_RESPONSE_INVALID",
  "UPSTREAM_RESPONSE_TOO_LARGE",
  "MCP_PROTOCOL_ERROR",
  "MCP_TOOL_ERROR",
  "CONVERSATION_UNAVAILABLE",
  "CAPACITY_EXCEEDED",
  "PUBLIC_PROJECT_NOT_FOUND",
  "PUBLIC_CAREER_RECORD_NOT_FOUND",
  "PUBLIC_LEARNING_RECORD_NOT_FOUND",
  "PUBLIC_SOURCE_NOT_FOUND",
  "PUBLIC_DOCUMENT_NOT_FOUND",
  "INTERNAL_ERROR",
] as const);

export type BffErrorCode = (typeof bffErrorCodes)[number];

export function isBffErrorCode(value: unknown): value is BffErrorCode {
  return bffErrorCodes.some(code => code === value);
}

export interface SafeBffError {
  readonly code: BffErrorCode;
  readonly correlationId: string;
  /** Interromper a espera não comprova que o serviço interrompeu a execução. */
  readonly outcome: "not-started" | "unknown";
}
