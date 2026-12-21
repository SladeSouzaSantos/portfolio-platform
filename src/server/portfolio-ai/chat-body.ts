import "server-only";
import { BffFault } from "../http/errors.ts";
import { isRecord } from "../http/payload.ts";

const maxBytes = 32_768;

export async function readChatObject(request: Request, signal?: AbortSignal) {
  if (request.headers.get("content-type") !== "application/json" || !request.body) throw new BffFault("REQUEST_INVALID");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  let data = "";
  let bytes = 0;
  try {
    for (;;) {
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      const chunk = await reader.read();
      if (signal?.aborted) throw new BffFault("REQUEST_CANCELLED");
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) throw new BffFault("REQUEST_INVALID");
      data += decoder.decode(chunk.value, { stream: true });
    }
    const payload: unknown = JSON.parse(data + decoder.decode());
    if (!isRecord(payload)) throw new BffFault("REQUEST_INVALID");
    return payload;
  } catch (error) {
    if (error instanceof BffFault) throw error;
    throw new BffFault("REQUEST_INVALID");
  } finally {
    signal?.removeEventListener("abort", abort);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
