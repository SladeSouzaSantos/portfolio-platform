/** Contratos de apresentação reutilizáveis por Studio e MCP.
 * Não são sessão autenticada, permissões de servidor ou contrato de API. */
export type AccessAudience = "public" | "administrative";
export type SessionPresentation =
  | { kind: "visitor" }
  | { kind: "administrator-preview"; displayName: string };
export type AccessNotice = "denied" | "expired" | "logout";
export type AdministrativeOperation = "create" | "update" | "delete" | "visibility" | "publish" | "synchronize";
export interface SessionPresentationActions {
  onLogin: () => void;
  onLogout: () => void;
  onAccessDenied: () => void;
  onSessionExpired: () => void;
}
export const audienceForSession = (session: SessionPresentation): AccessAudience => session.kind === "administrator-preview" ? "administrative" : "public";
