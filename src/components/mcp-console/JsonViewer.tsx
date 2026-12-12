"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Tooltip } from "@/components/Tooltip";
import type { JsonValue } from "@/data/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";

export function CopyJsonButton({ value, excerpt = false }: { value: string; excerpt?: boolean }) {
  const [status, setStatus] = useState<"idle" | "copying" | "success" | "error">("idle");
  const busy = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const label = status === "copying" ? text.copying : status === "success" ? text.copied : excerpt ? text.copyExcerpt : text.copy;
  async function copy() {
    if (busy.current) return;
    busy.current = true; setStatus("copying");
    try { await navigator.clipboard.writeText(value); if (mounted.current) setStatus("success"); }
    catch { if (mounted.current) setStatus("error"); }
    finally { busy.current = false; }
  }
  return <div className="shrink-0">
    <Tooltip content={status === "error" ? text.copyErrorHelp : label}><button type="button" aria-label={label} aria-disabled={status === "copying"} aria-busy={status === "copying"} onClick={copy} data-console-copy={status} className={`ds-press inline-flex size-(--ds-target-min) items-center justify-center rounded-control border-control-border bg-surface [border-width:var(--ds-border-width)] hover:bg-muted ${status === "success" ? "text-success" : status === "error" ? "text-error" : "text-primary"}`}><ConsoleIcon name={status === "success" ? "check" : status === "error" ? "info" : "copy"} /></button></Tooltip>
    <span role="status" aria-atomic="true" className="sr-only">{status === "success" ? text.copied : status === "error" ? text.copyErrorHelp : status === "copying" ? text.copying : ""}</span>
  </div>;
}

export function JsonCode({ value }: { value: JsonValue }) {
  const source = JSON.stringify(value, null, 2), nodes: ReactNode[] = [];
  const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
  let previous = 0;
  for (const match of source.matchAll(regex)) {
    const index = match.index;
    nodes.push(source.slice(previous, index));
    nodes.push(<span key={index} className={match[2] ? "text-muted-foreground" : match[1] ? "text-primary" : match[3] ? "text-info" : "text-foreground"}>{match[0]}</span>);
    previous = index + match[0].length;
  }
  nodes.push(source.slice(previous));
  return <pre tabIndex={0} aria-label="Visualização JSON somente leitura" className="max-h-[calc(var(--ds-space-4xl)*8)] overflow-auto whitespace-pre-wrap break-all rounded-card bg-background p-ds-lg font-mono text-caption leading-relaxed"><code>{nodes}</code></pre>;
}

export function JsonTree({ value, label = "resultado", depth = 0 }: { value: JsonValue; label?: string; depth?: number }) {
  if (value === null || typeof value !== "object" || depth >= 5) return <p className="break-words font-mono text-caption leading-relaxed"><span className="text-muted-foreground">{label}: </span><span className="text-primary">{JSON.stringify(value)}</span></p>;
  const entries = Object.entries(value);
  return <details open={depth < 1} className="min-w-0 rounded-card">
    <summary className="min-h-(--ds-target-min) cursor-pointer break-words rounded-control py-ds-sm font-mono text-caption font-medium">{label} <span className="font-normal text-muted-foreground">{Array.isArray(value) ? `[${entries.length} itens]` : `{${entries.length} campos}`}</span></summary>
    <div className="ms-ds-sm space-y-ds-md border-border ps-ds-md [border-inline-start-width:var(--ds-border-width)]">{entries.map(([key, child]) => <JsonTree key={key} label={typeof child === "object" && child !== null && !Array.isArray(child) && typeof child.name === "string" ? `${key} · ${child.name}` : key} value={child} depth={depth + 1} />)}{!entries.length && <p className="font-mono text-caption text-muted-foreground">{Array.isArray(value) ? "[]" : "{}"}</p>}</div>
  </details>;
}
