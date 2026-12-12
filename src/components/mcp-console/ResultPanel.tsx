"use client";

import { useState } from "react";
import type { ExecutionRecord } from "@/data/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";
import { CopyJsonButton, JsonCode, JsonTree } from "./JsonViewer";
import { ConsoleMotion } from "./ConsoleMotion";
export function outcomeTone(status: ExecutionRecord["status"]) { return status === "success" || status === "empty" ? "text-success" : status === "timeout" || status === "unknown" || status === "truncated" || status === "unsupported" ? "text-warning" : "text-error"; }
export function localDuration(duration: number) { return duration < 1 ? "< 1 ms" : `${duration.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ms`; }
export function ResultPanel({ record, busy, stale, onParameters }: { record: ExecutionRecord | null; busy: boolean; stale: boolean; onParameters: () => void }) {
  const [mode, setMode] = useState<"formatted" | "json">("formatted");
  return <section aria-labelledby="mcp-result-title" aria-busy={busy} className="min-w-0 overflow-hidden rounded-panel border-border bg-surface [border-width:var(--ds-border-width)] xl:self-start">
    <header className="flex items-center justify-between gap-ds-md border-border p-ds-lg [border-block-end-width:var(--ds-border-width)]"><h2 id="mcp-result-title" tabIndex={-1} className="flex items-center gap-ds-sm text-body font-semibold"><ConsoleIcon name="terminal" />{text.result}</h2>{record?.data !== undefined && <CopyJsonButton key={record.id} value={JSON.stringify(record.data, null, 2)} excerpt={record.status === "truncated"} />}</header>
    {!record ? <div className="space-y-ds-lg p-ds-xl lg:p-ds-2xl"><span aria-hidden="true" className="block font-mono text-heading-xl text-border">{"{ }"}</span><h3 className="text-heading-sm font-semibold">{busy ? text.running : text.resultEmptyTitle}</h3><p className="text-caption leading-relaxed text-muted-foreground">{text.resultEmptyHelp}</p><button type="button" onClick={onParameters} className="mcp-button"><ConsoleIcon name="arrow" />{text.returnParameters}</button></div> : <div className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
      <ConsoleMotion identity={record.id} move><div className="space-y-ds-md"><p className={`flex items-center gap-ds-sm text-caption font-semibold ${outcomeTone(record.status)}`}><ConsoleIcon name={record.status === "success" || record.status === "empty" ? "check" : "info"} />{text.outcomes[record.status].title}</p><p className="text-caption leading-relaxed text-muted-foreground">{text.outcomes[record.status].message}</p><p className="break-all font-mono text-caption">ƒ {record.tool}</p></div></ConsoleMotion>
      {stale && <p className="rounded-card bg-background p-ds-md text-caption text-warning">Resultado anterior. Execute novamente para refletir os parâmetros e o cenário atuais.</p>}
      <div className="flex flex-wrap items-center gap-x-ds-lg gap-y-ds-xs border-border py-ds-md font-mono text-caption text-muted-foreground [border-block-width:var(--ds-border-width)]"><span>{text.duration}: {localDuration(record.duration)}</span><span>{record.id}</span></div>
      {record.data !== undefined && <><div role="group" aria-label="Visualização do resultado" className="flex flex-wrap gap-ds-xs rounded-control bg-background p-ds-xs"><button type="button" aria-pressed={mode === "formatted"} onClick={() => setMode("formatted")} className="mcp-segment">{text.formatted}</button><button type="button" aria-pressed={mode === "json"} onClick={() => setMode("json")} className="mcp-segment">{text.resultJson}</button></div>{mode === "json" ? <JsonCode value={record.data} /> : <JsonTree value={record.data} />}</>}
      <p className="border-border pt-ds-md text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]">{text.resultNotice}</p>
    </div>}
  </section>;
}
