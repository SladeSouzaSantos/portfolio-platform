import "server-only";
import { isBffErrorCode, type BffErrorCode, type SafeBffError } from "../../contracts/bff/errors.ts";
import { createRequestContext, isCorrelationId, type RequestContext } from "./context.ts";

/** Erro interno sem URL, payload, stack upstream, challenge ou causa bruta. */
export class BffFault extends Error {
  readonly code: BffErrorCode;
  readonly outcome: SafeBffError["outcome"];
  readonly upstreamStatus?: number;
  readonly upstreamCorrelationId?: string;

  constructor(
    code: BffErrorCode,
    outcome: SafeBffError["outcome"] = "not-started",
    upstreamStatus?: number,
    upstreamCorrelationId?: string | null,
  ) {
    const known = isBffErrorCode(code);
    super(known ? code : "INTERNAL_ERROR");
    this.name = "BffFault";
    this.code = known ? code : "INTERNAL_ERROR";
    this.outcome = known && outcome === "not-started" ? "not-started" : "unknown";
    if (upstreamStatus !== undefined && Number.isInteger(upstreamStatus) && upstreamStatus >= 100 && upstreamStatus <= 599) this.upstreamStatus = upstreamStatus;
    if (isCorrelationId(upstreamCorrelationId)) this.upstreamCorrelationId = upstreamCorrelationId;
  }
}

export function toSafeBffError(error: unknown, context: RequestContext): SafeBffError {
  const fault = error instanceof BffFault && isBffErrorCode(error.code) ? error : undefined;
  return Object.freeze({
    code: fault?.code ?? "INTERNAL_ERROR",
    correlationId: isCorrelationId(context?.correlationId) ? context.correlationId : createRequestContext().correlationId,
    outcome: fault?.outcome === "not-started" ? "not-started" : "unknown",
  });
}
