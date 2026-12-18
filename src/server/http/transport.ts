import "server-only";
import type { ServerConfig } from "../config/environment.ts";
import { isCorrelationId, type RequestContext } from "./context.ts";
import { BffFault } from "./errors.ts";
import { invalidResponse } from "./payload.ts";
import { sseResponse } from "./sse.ts";
import { prepareUpstreamRequest, type UpstreamRequest } from "./upstreams.ts";

export type HttpFetch = (input: string, init: RequestInit) => Promise<Response>;
export interface UpstreamResponse {
  readonly status: number;
  readonly body: string;
  readonly contentType: string | null;
  readonly upstreamCorrelationId?: string;
}

/** Primitiva de infraestrutura. Fetch é obrigatório/injetado; não é cliente autenticado de negócio. */
export async function executeHttpRequest(config: ServerConfig, request: UpstreamRequest, context: RequestContext, fetchImplementation: HttpFetch, signal?: AbortSignal): Promise<UpstreamResponse> {
  const prepared = prepareUpstreamRequest(config, request, context);
  if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
  const controller = new AbortController();
  const expiresAt = performance.now() + prepared.timeoutMs;
  let stopped: BffFault | undefined;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let rejectStop: (error: BffFault) => void = () => {};
  const stopPromise = new Promise<never>((_, reject) => { rejectStop = reject; });
  const stop = (code: "REQUEST_CANCELLED" | "UPSTREAM_TIMEOUT") => {
    if (stopped) return;
    stopped = new BffFault(code, "unknown");
    controller.abort();
    void reader?.cancel().catch(() => {});
    rejectStop(stopped);
  };
  // Uma sequência de leituras já resolvidas pode adiar o timer do event loop.
  function checkDeadline() {
    if (!stopped && performance.now() >= expiresAt) stop("UPSTREAM_TIMEOUT");
    if (stopped) throw stopped;
  }
  const cancel = () => stop("REQUEST_CANCELLED");
  signal?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(() => stop("UPSTREAM_TIMEOUT"), prepared.timeoutMs);

  async function run(): Promise<UpstreamResponse> {
    if (signal?.aborted) cancel();
    if (stopped) throw stopped;
    const response = await fetchImplementation(prepared.url, { ...prepared.init, signal: controller.signal });
    try {
      checkDeadline();
      if (response.redirected || response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) throw new BffFault("UPSTREAM_REDIRECT_BLOCKED", "unknown");
      if (response.url && response.url !== prepared.url) throw new BffFault("UPSTREAM_REDIRECT_BLOCKED", "unknown");
      const correlation = response.headers.get("X-Correlation-ID");
      if (!response.ok) throw new BffFault("UPSTREAM_HTTP_ERROR", "unknown", response.status, correlation);
      if (prepared.rpcId !== undefined && (response.status !== 200 || response.headers.has("Mcp-Session-Id"))) return invalidResponse();
      const contentType = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() ?? null;
      if (response.status !== 204 && (!contentType || !prepared.mediaTypes.includes(contentType))) throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown");
      const metadata = {
        status: response.status,
        contentType,
        ...(isCorrelationId(correlation) ? { upstreamCorrelationId: correlation } : {}),
      };
      const declared = response.headers.get("Content-Length");
      if (declared !== null && (!/^\d+$/.test(declared) || !Number.isSafeInteger(Number(declared)) || Number(declared) > prepared.responseBytes)) throw new BffFault("UPSTREAM_RESPONSE_TOO_LARGE", "unknown");
      let size = 0;
      let bytes = new Uint8Array(0);
      reader = response.body?.getReader();
      const stream = prepared.rpcId !== undefined && contentType === "text/event-stream" ? sseResponse(prepared.rpcId) : undefined;
      if (reader) {
        while (true) {
          const chunk = await reader.read();
          checkDeadline();
          if (chunk.done) break;
          const nextSize = size + chunk.value.byteLength;
          if (nextSize > prepared.responseBytes) throw new BffFault("UPSTREAM_RESPONSE_TOO_LARGE", "unknown");
          if (stream) {
            size = nextSize;
            const body = stream(chunk.value);
            checkDeadline();
            if (body !== undefined) return Object.freeze({ ...metadata, body });
            continue;
          }
          // Não reter uma lista ilimitada de fragmentos ou seus buffers de origem.
          if (nextSize > bytes.length) {
            const capacity = Math.min(prepared.responseBytes, Math.max(nextSize, bytes.length * 2));
            const expanded = new Uint8Array(capacity);
            expanded.set(bytes);
            bytes = expanded;
          }
          bytes.set(chunk.value, size);
          size = nextSize;
        }
      }
      if (stream) return invalidResponse();
      let body: string;
      try { body = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)); }
      catch { throw new BffFault("UPSTREAM_RESPONSE_INVALID", "unknown"); }
      checkDeadline();
      return Object.freeze({ ...metadata, body });
    } finally {
      if (reader) { void reader.cancel().catch(() => {}); reader.releaseLock(); }
      else { void response.body?.cancel().catch(() => {}); }
    }
  }
  try { return await Promise.race([run(), stopPromise]); }
  catch (error) {
    if (stopped) throw stopped;
    if (error instanceof BffFault) throw error;
    throw new BffFault("UPSTREAM_UNAVAILABLE", "unknown");
  } finally {
    clearTimeout(timer); signal?.removeEventListener("abort", cancel);
  }
}
