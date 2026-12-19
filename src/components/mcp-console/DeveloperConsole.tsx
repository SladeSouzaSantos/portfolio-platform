"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { demoTools, catalogLabels, type CatalogState, type ConnectionState, type ExecutionRecord, type Scenario, type ToolName } from "@/data/mcp-console-demo";
import { canUseForm, executeDemo, validateParameters } from "@/lib/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";
import { ToolCatalog } from "./ToolCatalog";
import { ToolInspector, type EditorMode } from "./ToolInspector";
import { ResultPanel } from "./ResultPanel";
import { ConsoleHistory, ConsoleOverview, ConsoleSettings } from "./ConsolePanels";
import { ConsoleNavigation, type ConsoleArea } from "./ConsoleNavigation";
import { PixelGridTransition, type AreaRequest } from "./PixelGridTransition";
type View = ConsoleArea;

export function DeveloperConsole() {
  const [view, setView] = useState<View>("playground");
  const [request, setRequest] = useState<AreaRequest<View>>({ area: "playground", immediate: true, sequence: 0 });
  const [pane, setPane] = useState<"tools" | "parameters" | "result">("parameters");
  const [selected, setSelected] = useState<ToolName>("findProjectsByTechnology");
  const [drafts, setDrafts] = useState<Record<string, string>>(() => Object.fromEntries(demoTools.map(tool => [tool.name, JSON.stringify(tool.example, null, 2)])));
  const [mode, setMode] = useState<EditorMode>("form"), [scenario, setScenario] = useState<Scenario>("success");
  const [catalog, setCatalog] = useState<CatalogState>("ready"), [connectionPreview, setConnectionPreview] = useState<ConnectionState>("disconnected");
  const [validated, setValidated] = useState(false), [conversion, setConversion] = useState(false), [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<ExecutionRecord | null>(null), [history, setHistory] = useState<ExecutionRecord[]>([]), [notice, setNotice] = useState("");
  const root = useRef<HTMLDivElement>(null), running = useRef(false), sequence = useRef(0);
  const [focusRequest, setFocusRequest] = useState<{ selector: string } | null>(null);
  const appliedFocus = useRef<typeof focusRequest>(null);
  const tool = demoTools.find(tool => tool.name === selected)!;
  const raw = drafts[selected], validation = validateParameters(tool, raw), blocked = catalog !== "ready";
  useLayoutEffect(() => {
    if (focusRequest && appliedFocus.current !== focusRequest) {
      const target = root.current?.querySelector<HTMLElement>(focusRequest.selector) ?? root.current?.querySelector<HTMLElement>("[data-console-errors]");
      if (target && target.getClientRects().length && !target.closest("[inert]")) { appliedFocus.current = focusRequest; target.focus({ preventScroll: true }); }
    }
  }, [focusRequest, view, pane]);
  const focus = (selector: string) => setFocusRequest({ selector });
  function commitView(value: View) { setView(value); if (value === "explorer") setMode("schema"); else if (value === "playground" && mode === "schema") setMode(canUseForm(tool, raw) ? "form" : "json"); }
  function navigate(value: View, immediate = false) {
    if (root.current?.querySelector("[data-pixel-content]")?.contains(document.activeElement)) {
      const desktop = root.current.querySelector<HTMLButtonElement>(`.mcp-desktop-areas [data-area="${value}"]`);
      (desktop?.getClientRects().length ? desktop : root.current.querySelector<HTMLButtonElement>(".mcp-area-trigger"))?.focus({ preventScroll: true });
    }
    setRequest(previous => ({ area: value, immediate, sequence: previous.sequence + 1 }));
  }
  function selectTool(name: ToolName) {
    if (running.current) return;
    setSelected(name); setRecord(null); setValidated(false); setConversion(false); setNotice("");
    setPane("parameters");
    setMode(view === "explorer" ? "schema" : canUseForm(demoTools.find(tool => tool.name === name)!, drafts[name]) ? "form" : "json");
    focus("#mcp-tool-title");
  }
  function requestMode(value: EditorMode) {
    if (value === "form" && !canUseForm(tool, raw)) { setConversion(true); setNotice(text.conversionHelp); return; }
    setMode(value); setConversion(false);
  }
  function validate() {
    setValidated(true); setNotice(validation.ok ? text.validated : `${text.invalid}. ${validation.errors.map(error => `${error.path}: ${error.message}`).join(" ")}`);
    if (!validation.ok) { if (mode === "schema") setMode("json"); focus('[aria-invalid="true"]'); }
  }
  function run() {
    if (running.current || blocked) return;
    setValidated(true);
    if (!validation.ok) { validate(); return; }
    running.current = true; setBusy(true); setNotice(text.running);
    // As fixtures são pequenas: cálculo síncrono, sem espera simulada ou callback tardio.
    try {
      const start = performance.now();
      const outcome = executeDemo(tool.name, validation.value, scenario);
      const next: ExecutionRecord = { ...outcome, id: `demo-${String(++sequence.current).padStart(3, "0")}`, tool: tool.name, request: raw, scenario, createdAt: new Date().toISOString(), duration: performance.now() - start, environment: "demo-local" };
      setRecord(next); setHistory(previous => [next, ...previous].slice(0, 20));
      setPane("result");
      setNotice(`${text.demoTitle}. ${text.outcomes[next.status].title}. ${text.outcomes[next.status].message}`);
      focus("#mcp-result-title");
    } finally { running.current = false; setBusy(false); }
  }
  function inspect(previous: ExecutionRecord) {
    setSelected(previous.tool); setDrafts(values => ({ ...values, [previous.tool]: previous.request })); setScenario(previous.scenario); setRecord(previous); setMode("json"); setValidated(false); setConversion(false); setPane("result"); navigate("playground", true); focus("#mcp-result-title");
  }
  const workspace = view === "playground" || view === "explorer";
  return <div ref={root} data-mcp-console className="space-y-ds-lg [overflow-wrap:anywhere]">
    <header className="mcp-heading"><div className="min-w-0"><p className="flex items-center gap-ds-sm font-mono text-caption font-medium text-primary"><ConsoleIcon name="terminal" />{text.name}</p><h1 id="page-title" className="mt-ds-xs text-heading-md font-semibold sm:text-heading-lg">{text.title}</h1><p className="mt-ds-xs hidden text-caption text-muted-foreground sm:block">{text.subtitle}</p></div><span className="mcp-demo-badge">{text.local}</span></header>
    <aside aria-label={text.admin} className="mcp-demo-note"><ConsoleIcon name="info" className="size-ds-lg text-primary" /><p><strong className="font-medium text-foreground">{text.demoTitle}. </strong>{text.demoCompact}</p><Link href="/mcp-portfolio-server/catalog" className="mcp-button ms-auto">{text.discovery.open}</Link></aside>
    <ConsoleNavigation selected={request.area} count={history.length} immediate={request.immediate} onSelect={navigate} />
    <dl className="mcp-status"><div><dt>{text.connection}</dt><dd>{text.noServer}</dd></div><div><dt>{text.catalog}</dt><dd className={catalog === "ready" ? "text-primary" : "text-warning"}>{catalog === "ready" ? `${demoTools.length} ${text.examples}` : catalogLabels[catalog]}</dd></div><div><dt>{text.execution}</dt><dd>{busy ? text.running : record ? text.outcomes[record.status].title : text.waiting}</dd></div></dl>
    <PixelGridTransition value={view} request={request} onCommit={commitView}>
    <div id="mcp-console-view" role="region" aria-label={text.nav[view]} className="space-y-ds-md" data-console-area={view}>
      {workspace && <>{blocked && <div className="flex flex-wrap items-center justify-between gap-ds-md rounded-card border-warning bg-surface p-ds-lg [border-width:var(--ds-border-width)]"><p className="text-caption text-warning">{text.catalogMessages[catalog]}</p><button type="button" onClick={() => setCatalog("ready")} className="mcp-button">{text.restoreCatalog}</button></div>}
      {view === "playground" && <div role="tablist" aria-label={text.workspace} className="mcp-workspace-tabs">{(["tools", "parameters", "result"] as const).map(value => <button key={value} id={`mcp-pane-${value}`} role="tab" type="button" aria-selected={pane === value} aria-controls={`mcp-panel-${value}`} tabIndex={pane === value ? 0 : -1} onClick={() => setPane(value)} onKeyDown={event => { const keys = ["tools", "parameters", "result"] as const; let index = keys.indexOf(value); if (event.key === "ArrowRight") index = (index + 1) % 3; else if (event.key === "ArrowLeft") index = (index + 2) % 3; else if (event.key === "Home") index = 0; else if (event.key === "End") index = 2; else return; event.preventDefault(); setPane(keys[index]); document.getElementById(`mcp-pane-${keys[index]}`)?.focus({ preventScroll: true }); }} className="mcp-segment">{text[value]}</button>)}</div>}
      <div className={`mcp-workspace ${view === "explorer" ? "mcp-explorer" : ""}`} data-pane={pane}>
        <div id="mcp-panel-tools" data-workspace-pane="tools" className="min-w-0" role={view === "playground" ? "tabpanel" : undefined} aria-labelledby={view === "playground" ? "mcp-pane-tools" : undefined}><ToolCatalog tools={demoTools} selected={selected} state={catalog} busy={busy} onSelect={selectTool} onRestore={() => setCatalog("ready")} alwaysExpanded={view === "playground"} /></div>
        <div id="mcp-panel-parameters" data-workspace-pane="parameters" className="min-w-0" role={view === "playground" ? "tabpanel" : undefined} aria-labelledby={view === "playground" ? "mcp-pane-parameters" : undefined}><ToolInspector tool={tool} raw={raw} mode={mode} validation={validation} showValidation={validated} conversionError={conversion} scenario={scenario} busy={busy} blocked={blocked} explorer={view === "explorer"}
          onRaw={value => { setDrafts(previous => ({ ...previous, [selected]: value })); setConversion(false); }} onMode={requestMode} onScenario={setScenario} onValidate={validate} onRun={run} onReset={() => { setDrafts(previous => ({ ...previous, [selected]: JSON.stringify(tool.example, null, 2) })); setValidated(false); setConversion(false); }} onPlayground={() => { setPane("parameters"); navigate("playground"); }} /></div>
        {view === "playground" && <div id="mcp-panel-result" data-workspace-pane="result" className="min-w-0" role="tabpanel" aria-labelledby="mcp-pane-result"><ResultPanel record={record} busy={busy} stale={!!record && (raw !== record.request || scenario !== record.scenario || blocked)} onParameters={() => { setPane("parameters"); setMode(canUseForm(tool, raw) ? "form" : "json"); focus("#mcp-tool-title"); }} /></div>}
      </div></>}
      {view === "overview" && <ConsoleOverview onPlayground={() => navigate("playground")} onExplorer={() => navigate("explorer")} />}
      {view === "history" && <ConsoleHistory records={history} onInspect={inspect} onClear={() => { setHistory([]); setNotice("Histórico demonstrativo removido da memória desta página."); }} />}
      {view === "settings" && <ConsoleSettings catalog={catalog} connection={connectionPreview} onCatalog={setCatalog} onConnection={setConnectionPreview} />}
    </div>
    </PixelGridTransition>
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{notice}</p>
    <p className="flex flex-wrap justify-between gap-ds-sm border-border pt-ds-md font-mono text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]"><span>{text.admin}</span><span>fixtures / demo-local · {text.contract}</span></p>
  </div>;
}
