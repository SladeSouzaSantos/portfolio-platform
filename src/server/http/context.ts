import "server-only";
import { randomUUID } from "node:crypto";

export interface RequestContext { readonly correlationId: string }

export function isCorrelationId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

/** Não aceita identificador, ator ou headers recebidos do navegador. */
export function createRequestContext(): RequestContext {
  return Object.freeze({ correlationId: randomUUID() });
}
