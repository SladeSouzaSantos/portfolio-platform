import "server-only";
import { invalidResponse, isRecord, parseJson } from "./payload.ts";

// A resposta final encerra a leitura. Comentários e notificações não são resultados.
export function sseResponse(id: number) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  let afterCr = false;
  let data: string[] = [];

  return (bytes: Uint8Array): string | undefined => {
    let chunk: string;
    try { chunk = decoder.decode(bytes, { stream: true }); }
    catch { return invalidResponse(); }
    if (!chunk) return;
    if (afterCr && chunk.startsWith("\n")) chunk = chunk.slice(1);
    afterCr = chunk.endsWith("\r");
    const lines = chunk.split(/\r\n|\r|\n/);
    lines[0] = pending + lines[0];
    pending = lines.pop() ?? "";

    for (const line of lines) {
      if (line === "" && data.length) {
        const body = data.join("\n");
        data = [];
        const event = parseJson(body);
        if (!isRecord(event) || event.jsonrpc !== "2.0") return invalidResponse();
        if (event.id === id) return body;
        if (Object.hasOwn(event, "id") || typeof event.method !== "string" ||
            Object.hasOwn(event, "result") || Object.hasOwn(event, "error")) return invalidResponse();
      } else if (line === "data" || line.startsWith("data:")) {
        data.push(line.slice(5).replace(/^ /, ""));
      }
    }
  };
}
