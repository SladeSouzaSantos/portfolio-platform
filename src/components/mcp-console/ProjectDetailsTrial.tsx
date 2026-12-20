"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { McpCatalogTool } from "@/contracts/bff/mcp-catalog";
import { projectDetailsTool, type ProjectDetailsArguments, type ProjectDetailsTrialResult } from "@/contracts/bff/mcp-project-trial";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleMotion } from "./ConsoleMotion";
import { DiscoveredArguments } from "./DiscoveredArguments";
import { JsonCode, JsonTree } from "./JsonViewer";

type RunState =
  | { phase: "pending" | "cancelled" | "unavailable"; args: ProjectDetailsArguments }
  | { phase: "complete"; args: ProjectDetailsArguments; result: ProjectDetailsTrialResult };

const copy = text.projectTrial;

export function ProjectDetailsTrial({ tool, execute }: {
  tool: McpCatalogTool;
  execute: (args: ProjectDetailsArguments, signal: AbortSignal) => Promise<ProjectDetailsTrialResult>;
}) {
  const titleId = useId();
  const active = useRef<AbortController | null>(null);
  const [state, setState] = useState<RunState>();
  const [json, setJson] = useState(false);
  useEffect(() => () => active.current?.abort(), []);

  if (tool.name !== projectDetailsTool) return null;

  async function run(id: string) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const args = { id };
    setJson(false);
    setState({ phase: "pending", args });
    try {
      const result = await execute(args, controller.signal);
      if (!controller.signal.aborted) setState({ phase: "complete", args, result });
    } catch {
      if (!controller.signal.aborted) setState({ phase: "unavailable", args });
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  function cancel() {
    active.current?.abort();
    active.current = null;
    setState(current => current?.phase === "pending" ? { phase: "cancelled", args: current.args } : current);
  }

  const result = state?.phase === "complete" ? state.result : undefined;
  const detail = result?.kind === "result" ? result.detail : undefined;
  const message = state?.phase === "pending" ? copy.pending :
    state?.phase === "cancelled" ? copy.cancelled :
    state?.phase === "unavailable" ? integrationErrorMessage("UPSTREAM_UNAVAILABLE") :
    result?.kind === "error" ? integrationErrorMessage(result.code) :
    detail ? (detail.found ? copy.found : copy.notFound) : "";

  return <div className="space-y-ds-lg">
    <DiscoveredArguments tool={tool} pending={state?.phase === "pending"} onExecute={draft => {
      if (typeof draft.id === "string") void run(draft.id);
    }} />
    <section aria-labelledby={titleId} className="min-w-0 space-y-ds-md rounded-panel border-border bg-surface p-ds-lg [border-width:var(--ds-border-width)]">
      <h2 id={titleId} className="text-body font-semibold">{text.result}</h2>
      <p role="status" className={result?.kind === "error" ? "text-error" : "text-muted-foreground"}>{message}</p>
      {state?.phase === "pending" && <button type="button" className="mcp-button" onClick={cancel}>{copy.cancel}</button>}
      {state && <div aria-busy={state.phase === "pending"} className="space-y-ds-md">
        <h3 className="text-caption font-medium">{copy.sent}</h3>
        <JsonCode value={state.args} />
        {result && <dl className="space-y-ds-xs">
          <dt className="text-caption text-muted-foreground">{copy.correlation}</dt>
          <dd className="break-all font-mono text-caption">{result.correlationId}</dd>
        </dl>}
        {detail?.found && result && <ConsoleMotion identity={result.correlationId} move>
          <div role="group" aria-label={copy.view} className="mb-ds-md flex flex-wrap gap-ds-xs">
            <button type="button" aria-pressed={!json} className="mcp-segment" onClick={() => setJson(false)}>{text.formatted}</button>
            <button type="button" aria-pressed={json} className="mcp-segment" onClick={() => setJson(true)}>{text.resultJson}</button>
          </div>
{json ? <JsonCode value={detail} /> : <JsonTree value={detail.data} />}
        </ConsoleMotion>}
      </div>}
    </section>
  </div>;
}
