"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { demoTools, catalogLabels, type CatalogState, type ConnectionState, type ExecutionRecord, type Scenario, type ToolName } from "@/data/mcp-console-demo";
import { canUseForm, executeDemo, validateParameters } from "@/lib/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";
import { ToolCatalog } from "./ToolCatalog";
import { ToolInspector, type EditorMode } from "./ToolInspector";
import { ResultPanel } from "./ResultPanel";
import { ConsoleHistory, ConsoleOverview, ConsoleSettings } from "./ConsolePanels";
type View = keyof typeof text.nav;
const icons = { overview: "overview", explorer: "tools", playground: "terminal", history: "history", settings: "settings" } as const;

export function DeveloperConsole() {
  const [view, setView] = useState<View>("playground");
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
      appliedFocus.current = focusRequest;
      (root.current?.querySelector<HTMLElement>(focusRequest.selector) ?? root.current?.querySelector<HTMLElement>("[data-console-errors]"))?.focus();
    }
  }, [focusRequest]);
  const focus = (selector: string) => setFocusRequest({ selector });
  function navigate(value: View) { setView(value); if (value === "explorer") setMode("schema"); else if (value === "playground" && mode === "schema") setMode(canUseForm(tool, raw) ? "form" : "json"); }
  function selectTool(name: ToolName) {
    if (running.current) return;
    setSelected(name); setRecord(null); setValidated(false); setConversion(false); setNotice("");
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
      setNotice(`${text.demoTitle}. ${text.outcomes[next.status].title}. ${text.outcomes[next.status].message}`);
      focus("#mcp-result-title");
    } finally { running.current = false; setBusy(false); }
  }
  function inspect(previous: ExecutionRecord) {
    setSelected(previous.tool); setDrafts(values => ({ ...values, [previous.tool]: previous.request })); setScenario(previous.scenario); setRecord(previous); setMode("json"); setValidated(false); setConversion(false); setView("playground"); focus("#mcp-result-title");
  }
  const workspace = view === "playground" || view === "explorer";
  return <div ref={root} data-mcp-console className="space-y-ds-lg [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-ds-lg"><div className="min-w-0"><p className="flex items-center gap-ds-sm font-mono text-caption font-medium tracking-wide text-primary"><ConsoleIcon name="terminal" />{text.name}</p><h1 id="page-title" className="mt-ds-sm text-heading-lg font-semibold sm:text-heading-xl">{text.title}</h1><p className="mt-ds-sm text-caption leading-relaxed text-muted-foreground">{text.subtitle}</p></div><div className="hidden rounded-card border-border bg-surface px-ds-lg py-ds-md [border-width:var(--ds-border-width)] lg:block"><p className="font-mono text-caption font-semibold text-primary">{text.local}</p><p className="mt-ds-xs text-caption text-muted-foreground">{text.noServerHelp}</p></div></header>
    <aside aria-label={text.admin} className="flex items-start gap-ds-md rounded-card border-border bg-surface px-ds-lg py-ds-md text-caption leading-relaxed text-muted-foreground [border-width:var(--ds-border-width)]"><ConsoleIcon name="info" className="mt-ds-xs size-ds-lg text-primary" /><p><strong className="font-medium text-foreground">{text.demoTitle}. </strong><span className="hidden sm:inline">{text.demoMessage}</span><span className="sm:hidden">{text.demoCompact}</span></p></aside>
    <nav aria-label="Navegação do Developer Console"><div className="hidden flex-wrap gap-ds-xs rounded-panel border-border bg-surface p-ds-xs [border-width:var(--ds-border-width)] md:flex">{(Object.keys(text.nav) as View[]).map(value => <button key={value} type="button" aria-current={view === value ? "page" : undefined} aria-controls="mcp-console-view" onClick={() => navigate(value)} className="mcp-segment flex items-center gap-ds-sm"><ConsoleIcon name={icons[value]} />{text.nav[value]}{value === "history" && history.length > 0 && <span className="rounded-control bg-background px-ds-sm font-mono">{history.length}</span>}</button>)}</div><label className="block space-y-ds-sm md:hidden"><span className="text-caption font-medium">{text.area}</span><select value={view} onChange={event => navigate(event.target.value as View)} className="mcp-control">{Object.entries(text.nav).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></nav>
    <div id="mcp-console-view" className="space-y-ds-lg">
      <dl className="flex flex-wrap gap-x-ds-xl gap-y-ds-md rounded-card border-border bg-background px-ds-lg py-ds-md font-mono text-caption [border-width:var(--ds-border-width)]"><div className="flex gap-ds-sm"><dt className="text-muted-foreground">{text.connection}</dt><dd>{text.noServer}</dd></div><div className="flex gap-ds-sm"><dt className="text-muted-foreground">{text.catalog}</dt><dd className={catalog === "ready" ? "text-primary" : "text-warning"}>{catalog === "ready" ? `${demoTools.length} ${text.examples}` : catalogLabels[catalog]}</dd></div><div className="flex gap-ds-sm"><dt className="text-muted-foreground">{text.execution}</dt><dd>{busy ? text.running : record ? text.outcomes[record.status].title : text.waiting}</dd></div></dl>
      {workspace && <>{blocked && <div className="flex flex-wrap items-center justify-between gap-ds-md rounded-card border-warning bg-surface p-ds-lg [border-width:var(--ds-border-width)]"><p className="text-caption text-warning">{text.catalogMessages[catalog]}</p><button type="button" onClick={() => setCatalog("ready")} className="mcp-button">{text.restoreCatalog}</button></div>}<div className={`grid items-start gap-ds-md ${view === "playground" ? "md:grid-cols-2 xl:grid-cols-[minmax(0,0.7fr)_minmax(0,1.4fr)_minmax(0,1.2fr)]" : "xl:grid-cols-[minmax(0,0.8fr)_minmax(0,2.5fr)]"}`}>
        <div className="min-w-0 md:col-span-2 xl:col-span-1"><ToolCatalog selected={selected} state={catalog} busy={busy} onSelect={selectTool} onRestore={() => setCatalog("ready")} /></div>
        <ToolInspector tool={tool} raw={raw} mode={mode} validation={validation} showValidation={validated} conversionError={conversion} scenario={scenario} busy={busy} blocked={blocked} explorer={view === "explorer"}
          onRaw={value => { setDrafts(previous => ({ ...previous, [selected]: value })); setConversion(false); }} onMode={requestMode} onScenario={setScenario} onValidate={validate} onRun={run} onReset={() => { setDrafts(previous => ({ ...previous, [selected]: JSON.stringify(tool.example, null, 2) })); setValidated(false); setConversion(false); }} onPlayground={() => navigate("playground")} />
        {view === "playground" && <ResultPanel record={record} busy={busy} stale={!!record && (raw !== record.request || scenario !== record.scenario || blocked)} onParameters={() => { setMode(canUseForm(tool, raw) ? "form" : "json"); focus("#mcp-tool-title"); }} />}
      </div></>}
      {view === "overview" && <ConsoleOverview onPlayground={() => navigate("playground")} onExplorer={() => navigate("explorer")} />}
      {view === "history" && <ConsoleHistory records={history} onInspect={inspect} onClear={() => { setHistory([]); setNotice("Histórico demonstrativo removido da memória desta página."); }} />}
      {view === "settings" && <ConsoleSettings catalog={catalog} connection={connectionPreview} onCatalog={setCatalog} onConnection={setConnectionPreview} />}
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{notice}</p>
    <p className="flex flex-wrap justify-between gap-ds-sm border-border pt-ds-md font-mono text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]"><span>{text.admin}</span><span>fixtures / demo-local · {text.contract}</span></p>
  </div>;
}
