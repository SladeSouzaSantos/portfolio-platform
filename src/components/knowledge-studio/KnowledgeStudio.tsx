"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { domains, type Area, type Domain, type PreviewState } from "@/data/knowledge-studio-demo";
import { defaultQuery, recordById, type Query } from "@/lib/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioSidebar } from "./StudioSidebar";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";
import { PreviewNotice } from "./StudioParts";
import { StudioDashboard } from "./StudioDashboard";
import { CatalogTable } from "./CatalogTable";
import { RecordInspector } from "./RecordInspector";
import { VortexTransition, type StudioAreaRequest } from "./VortexTransition";
import { getReducedMotion } from "@/lib/motion-preference";

export function KnowledgeStudio() {
  const [area, setArea] = useState<Area>("dashboard"), [collapsed, setCollapsed] = useState(false);
  const [request, setRequest] = useState<StudioAreaRequest>({ area: "dashboard", immediate: false, sequence: 0, completed: false });
  const [queries, setQueries] = useState(() => Object.fromEntries(domains.map(domain => [domain, { ...defaultQuery }])) as Record<Domain, Query>);
  const [selections, setSelections] = useState(() => Object.fromEntries(domains.map(domain => [domain, [] as string[]])) as Record<Domain, string[]>);
  const [previews, setPreviews] = useState<Partial<Record<Area, PreviewState>>>({});
  const [trail, setTrail] = useState<string[]>([]), [focusRequest, setFocusRequest] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null), lastFocus = useRef(0);
  const state = previews[area] ?? "ready", record = recordById(trail.at(-1) ?? "");
  useLayoutEffect(() => {
    if (focusRequest === lastFocus.current) return;
    const element = heading.current;
    element?.focus({ preventScroll: true });
    const bounds = element?.getBoundingClientRect();
    if (bounds && (bounds.top < 0 || bounds.bottom > innerHeight)) element?.scrollIntoView({ block: "nearest", behavior: "instant" });
    lastFocus.current = focusRequest;
  }, [focusRequest]);
  function navigate(next: Area, completed = false) {
    const immediate = getReducedMotion() || !!document.activeElement?.matches(":focus-visible");
    setRequest(previous => ({ area: next, immediate, completed, sequence: previous.sequence + 1 }));
  }
  function commitArea(next: Area) {
    if (request.completed && next === "courses") setQueries(previous => ({ ...previous, courses: { ...defaultQuery, courseStatus: "completed" } }));
    setArea(next);
  }
  function updateQuery(domain: Domain, patch: Partial<Query>) { setQueries(previous => ({ ...previous, [domain]: { ...previous[domain], ...patch, page: patch.page ?? 1 } })); }
  function select(domain: Domain, ids: string[], checked: boolean) { setSelections(previous => ({ ...previous, [domain]: checked ? [...new Set([...previous[domain], ...ids])] : previous[domain].filter(id => !ids.includes(id)) })); }
  const restore = () => setPreviews(previous => ({ ...previous, [area]: "ready" }));
  return <div className="ks-shell">
    <header className="ks-product-header"><div><p className="ks-eyebrow">{text.name}</p><h1 id="page-title">{text.title}<span className="ks-badge">{text.local}</span></h1><p className="ks-product-subtitle">{text.subtitle}</p></div><span className="ks-product-mark" aria-hidden="true"><StudioIcon name="sources" /></span></header>
    <div className="ks-demo-notice"><StudioIcon name="info" /><p><strong>{text.messages.KS_DEMO_MODE.title}.</strong> {text.demoScope}</p></div>
    <div className="ks-workspace" data-collapsed={collapsed}><StudioSidebar area={area} target={request.area} immediate={request.immediate} collapsed={collapsed} onCollapse={() => setCollapsed(value => !value)} onNavigate={navigate} /><section id="ks-area" className="ks-workspace-main" aria-labelledby="ks-area-title">
      <VortexTransition value={area} request={request} onCommit={commitArea} onSettled={() => setFocusRequest(value => value + 1)}>
      <header className="ks-area-header"><div><div className="ks-area-title"><StudioIcon name={area} /><h2 id="ks-area-title" ref={heading} tabIndex={-1}>{text.areas[area]}</h2></div><p>{text.areaDescriptions[area]}</p></div><details className="ks-preview"><summary>{text.preview}</summary><div><p>{text.previewHelp}</p><label><span className="sr-only">{text.preview}</span><select className="ks-control" aria-label={text.preview} value={state} onChange={event => setPreviews(previous => ({ ...previous, [area]: event.target.value as PreviewState }))}>{Object.entries(text.states).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div></details></header>
      {area !== "dashboard" && <div className="ks-write-scope"><p>{text.writeHelp}</p><button type="button" className="ks-button" disabled>{text.newRecord}</button></div>}
      <PreviewNotice state={state} dashboard={area === "dashboard"} onRestore={restore} />
      <StudioMotion identity={`${area}-${state}`} busy={state === "loading"}>{area === "dashboard" ? <StudioDashboard state={state} onNavigate={navigate} onInspect={id => setTrail([id])} /> : <CatalogTable domain={area} query={queries[area]} selected={selections[area]} state={state} onQuery={patch => updateQuery(area, patch)} onSelect={(ids, checked) => select(area, ids, checked)} onClear={() => setQueries(previous => ({ ...previous, [area]: { ...defaultQuery } }))} onInspect={id => setTrail([id])} />}</StudioMotion>
      </VortexTransition>
      <footer className="ks-workspace-footer"><span className="ks-status-dot" aria-hidden="true" /><p>{text.readOnly} · {text.noAudit}</p></footer>
    </section></div>
    {record && <RecordInspector record={record} canGoBack={trail.length > 1} partial={state === "partial"} onNavigate={id => { if (recordById(id)) setTrail(previous => [...previous, id]); }} onBack={() => setTrail(previous => previous.slice(0, -1))} onClose={() => setTrail([])} onRestoreSources={restore} />}
  </div>;
}
