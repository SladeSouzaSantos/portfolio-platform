"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { domains, type Area, type Domain, type PreviewState } from "@/data/knowledge-studio-demo";
import { defaultQuery, recordById, recordsForAudience, type Query } from "@/lib/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioSidebar } from "./StudioSidebar";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";
import { PreviewNotice } from "./StudioParts";
import { PublicStudioDashboard } from "./PublicStudioDashboard";
import { StudioDashboard } from "./StudioDashboard";
import { CatalogTable } from "./CatalogTable";
import { RecordInspector } from "./RecordInspector";
import { ModularAssemblyTransition, type StudioAreaRequest } from "./ModularAssemblyTransition";
import { AuthenticationPreview } from "@/components/access/AuthenticationPreview";
import { SessionControls } from "@/components/access/SessionControls";
import { audienceForSession, type SessionPresentation, type AccessNotice, type AdministrativeOperation } from "@/lib/access-presentation";
import accessText from "@/utils/access.pt-BR.json";
import { AdministrativePreview, type OperationPreview } from "./AdministrativePreview";
import { getReducedMotion } from "@/lib/motion-preference";
import { PublicProjectsList } from "./PublicProjectsList";
import { PublicProjectCatalog } from "./PublicProjectCatalog";
import { PublicCareerCatalog } from "./PublicCareerCatalog";
import { PublicDocumentsCatalog } from "./PublicDocumentsCatalog";
import { PublicSourcesCatalog } from "./PublicSourcesCatalog";
import { PublicLearningCatalog } from "./PublicLearningCatalog";
import type { PublicLearningRelation } from "@/contracts/bff/public-learning";

export function KnowledgeStudio({ publicProjectsDev = false, publicProjectDetailsDev = false, publicCareerDev = false, publicLearningDev = false, publicSourcesDev = false, publicDocumentsDev = false, publicDashboardDev = false }: {
  publicProjectsDev?: boolean; publicProjectDetailsDev?: boolean; publicCareerDev?: boolean; publicLearningDev?: boolean; publicSourcesDev?: boolean; publicDocumentsDev?: boolean; publicDashboardDev?: boolean;
}) {
  const [session, setSession] = useState<SessionPresentation>({ kind: "visitor" });
  const [loginOpen, setLoginOpen] = useState(false), [notice, setNotice] = useState<AccessNotice | null>(null);
  const [operation, setOperation] = useState<OperationPreview | null>(null);
  const accessFocus = useRef(false);
  const audience = audienceForSession(session), administrative = audience === "administrative";
  const records = recordsForAudience(audience);
  const [area, setArea] = useState<Area>("dashboard"), [collapsed, setCollapsed] = useState(false);
  const [request, setRequest] = useState<StudioAreaRequest>({ area: "dashboard", immediate: false, sequence: 0, completed: false });
  const [queries, setQueries] = useState(() => Object.fromEntries(domains.map(domain => [domain, { ...defaultQuery }])) as Record<Domain, Query>);
  const [selections, setSelections] = useState(() => Object.fromEntries(domains.map(domain => [domain, [] as string[]])) as Record<Domain, string[]>);
  const [previews, setPreviews] = useState<Partial<Record<Area, PreviewState>>>({});
  const [trail, setTrail] = useState<string[]>([]), [focusRequest, setFocusRequest] = useState(0);
  const [linkedRecord, setLinkedRecord] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null), lastFocus = useRef(0);
  const liveProjects = publicProjectsDev && !administrative && area === "projects";
  const liveCareer = publicCareerDev && !administrative && (area === "experiences" || area === "education") ? area : undefined;
  const liveLearning = publicLearningDev && !administrative && (area === "courses" || area === "skills") ?
    (area === "courses" ? "courses" : "competencies") : undefined;
  const liveSources = publicSourcesDev && !administrative && area === "sources";
  const liveDocuments = publicDocumentsDev && !administrative && area === "snapshots";
  const liveDashboard = publicDashboardDev && !administrative && area === "dashboard";
  const liveArea = liveDashboard || liveDocuments || liveSources || liveProjects || liveCareer !== undefined || liveLearning !== undefined;
  const state = liveArea ? "ready" : previews[area] ?? "ready";
  const record = liveArea ? undefined : recordById(trail.at(-1) ?? "", records);
  useLayoutEffect(() => {
    if (focusRequest === lastFocus.current) return;
    const element = heading.current;
    element?.focus({ preventScroll: true });
    const bounds = element?.getBoundingClientRect();
    if (bounds && (bounds.top < 0 || bounds.bottom > innerHeight)) element?.scrollIntoView({ block: "nearest", behavior: "instant" });
    lastFocus.current = focusRequest;
  }, [focusRequest]);
  function navigate(next: Area, completed = false, recordId?: string) {
    setLinkedRecord(recordId);
    const immediate = getReducedMotion() || !!document.activeElement?.matches(":focus-visible");
    setRequest(previous => ({ area: next, immediate, completed, sequence: previous.sequence + 1 }));
  }
  function commitArea(next: Area) {
    if (request.completed && next === "courses") setQueries(previous => ({ ...previous, courses: { ...defaultQuery, courseStatus: "completed" } }));
    if (!administrative && ((publicProjectsDev && next === "projects") ||
        (publicCareerDev && (next === "experiences" || next === "education")) ||
        (publicLearningDev && (next === "courses" || next === "skills")) || (publicSourcesDev && next === "sources") || (publicDocumentsDev && next === "snapshots") || (publicDashboardDev && next === "dashboard"))) setTrail([]);
    setArea(next);
  }
  function changeSession(next: SessionPresentation, nextNotice: AccessNotice | null = null) {
    accessFocus.current = true; setSession(next); setNotice(nextNotice); setLoginOpen(false); setOperation(null); setTrail([]); setLinkedRecord(undefined);
    if (next.kind === "visitor") {
      setQueries(Object.fromEntries(domains.map(domain => [domain, { ...defaultQuery }])) as Record<Domain, Query>);
      setSelections(Object.fromEntries(domains.map(domain => [domain, [] as string[]])) as Record<Domain, string[]>);
    }
    setRequest(previous => ({ ...previous, immediate: true, completed: false, sequence: previous.sequence + 1 }));
  }
  function settleArea() {
    if (accessFocus.current) { accessFocus.current = false; document.querySelector<HTMLElement>("[data-session-focus]")?.focus({ preventScroll: true }); }
    else setFocusRequest(value => value + 1);
  }
  function openOperation(type: AdministrativeOperation, recordId?: string) {
    if (!administrative) { setNotice("denied"); return; }
    const target = recordId ? recordById(recordId, records) : undefined;
    const domain = target?.domain ?? (area === "dashboard" ? "projects" : area);
    setOperation({ operation: type, domain, record: target });
  }
  function updateQuery(domain: Domain, patch: Partial<Query>) { setQueries(previous => ({ ...previous, [domain]: { ...previous[domain], ...patch, page: patch.page ?? 1 } })); }
  function select(domain: Domain, ids: string[], checked: boolean) { setSelections(previous => ({ ...previous, [domain]: checked ? [...new Set([...previous[domain], ...ids])] : previous[domain].filter(id => !ids.includes(id)) })); }
  const restore = () => setPreviews(previous => ({ ...previous, [area]: "ready" }));
  const publicAreas: Record<Domain, boolean> = {
    projects: publicProjectsDev, experiences: publicCareerDev, education: publicCareerDev,
    courses: publicLearningDev, skills: publicLearningDev, sources: publicSourcesDev, snapshots: publicDocumentsDev,
  };
  const publicRelations = {
    canOpen: (type: PublicLearningRelation["type"]) => type === "projects" ? publicProjectsDev && publicProjectDetailsDev :
      type === "courses" ? publicLearningDev : publicCareerDev,
    open: (type: PublicLearningRelation["type"], id: string) => navigate(type, false, id),
  };
  return <div className="ks-shell">
    <header className="ks-product-header"><div><p className="ks-eyebrow">{text.name}</p><h1 id="page-title">{text.title}<span className="ks-badge">{liveArea ? text.publicProjects.devBadge : text.local}</span></h1><p className="ks-product-subtitle">{text.subtitle}</p></div><SessionControls animatedLogin session={session} onLogin={() => { setNotice(null); setLoginOpen(true); }} onLogout={() => changeSession({ kind: "visitor" }, "logout")} onAccessDenied={() => setNotice("denied")} onSessionExpired={() => changeSession({ kind: "visitor" }, "expired")} /></header>
    <div className="ks-demo-notice"><StudioIcon name="info" /><p>{liveArea ? <><strong>{text.publicCareer.devTitle}.</strong> {text.publicCareer.demoSeparation}</> : <><strong>{text.messages.KS_DEMO_MODE.title}.</strong> {text.demoScope}</>}</p></div>
    <div className="ks-access-context"><StudioIcon name={administrative ? "lock" : "eye"} /><p>{liveArea ? text.publicCareer.readOnly : administrative ? text.administrativeScope : text.publicScope}</p></div>
    {notice && <aside role={notice === "logout" ? "status" : "alert"} className="ks-notice"><StudioIcon name="info" /><div><h2 className="text-caption">{notice === "denied" ? text.messages.KS_ACCESS_DENIED.title : notice === "expired" ? text.messages.KS_SESSION_EXPIRED.title : accessText.logoutTitle}</h2><p className="ks-field-help">{notice === "denied" ? accessText.deniedHelp : notice === "expired" ? accessText.expiredHelp : accessText.logoutHelp}</p></div>{notice === "expired" && <button type="button" className="ks-button" onClick={() => setLoginOpen(true)}>{accessText.loginAgain}</button>}<button type="button" className="ks-text-button" onClick={() => setNotice(null)}>{accessText.dismiss}</button></aside>}
    <div className="ks-workspace" data-collapsed={collapsed}><StudioSidebar area={area} target={request.area} immediate={request.immediate} collapsed={collapsed} liveProjects={liveArea} onCollapse={() => setCollapsed(value => !value)} onNavigate={navigate} /><section id="ks-area" className="ks-workspace-main" aria-labelledby="ks-area-title">
      <ModularAssemblyTransition value={area} request={request} onCommit={commitArea} onSettled={settleArea}>
      <header className="ks-area-header"><div data-assembly-unit="structure"><div className="ks-area-title"><StudioIcon name={area} /><h2 id="ks-area-title" ref={heading} tabIndex={-1}>{text.areas[area]}</h2></div><p>{liveDashboard ? text.publicDashboard.description : liveDocuments ? text.publicDocuments.description : liveSources ? text.publicSources.description : liveLearning ? text.publicLearning[liveLearning].description : liveCareer ? text.publicCareer[liveCareer].description : liveProjects ? text.publicProjects.description : text.areaDescriptions[area]}</p></div>{!liveArea && <details className="ks-preview" data-assembly-unit="structure"><summary>{text.preview}</summary><div><p>{text.previewHelp}</p><label><span className="sr-only">{text.preview}</span><select className="ks-control" aria-label={text.preview} value={state} onChange={event => setPreviews(previous => ({ ...previous, [area]: event.target.value as PreviewState }))}>{Object.entries(text.states).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div></details>}</header>
      {area !== "dashboard" && !liveArea && <div className="ks-write-scope" data-assembly-unit="structure"><p>{administrative ? text.writeHelp : text.publicReadOnly}</p>{administrative && <button type="button" className="ks-button" onClick={() => openOperation("create")}>{text.newRecord}</button>}</div>}
      <PreviewNotice state={state} dashboard={area === "dashboard"} onRestore={restore} />
      <StudioMotion identity={`${area}-${state}`} busy={state === "loading"}>{liveDashboard ? <PublicStudioDashboard canNavigate={area => publicAreas[area]} onNavigate={navigate} /> : liveProjects ? (publicProjectDetailsDev ? <PublicProjectCatalog initialId={linkedRecord} /> : <PublicProjectsList />) : liveCareer ? <PublicCareerCatalog key={liveCareer} area={liveCareer} initialId={linkedRecord} onProject={publicProjectDetailsDev ? id => navigate("projects", false, id) : undefined} /> : liveLearning ? <PublicLearningCatalog key={liveLearning} area={liveLearning} initialId={linkedRecord} completed={request.completed} relations={publicRelations} /> : liveSources ? <PublicSourcesCatalog relations={{
        canOpen: type => type === "competencies" ? publicLearningDev : publicRelations.canOpen(type),
        open: (type, id) => navigate(type === "competencies" ? "skills" : type, false, id),
      }} /> : liveDocuments ? <PublicDocumentsCatalog relations={publicRelations} /> : area === "dashboard" ? <StudioDashboard state={state} records={records} administrative={administrative} onNavigate={navigate} onInspect={id => setTrail([id])} /> : <CatalogTable domain={area} records={records} administrative={administrative} query={queries[area]} selected={selections[area]} state={state} onQuery={patch => updateQuery(area, patch)} onSelect={(ids, checked) => select(area, ids, checked)} onClear={() => setQueries(previous => ({ ...previous, [area]: { ...defaultQuery } }))} onInspect={id => setTrail([id])} />}</StudioMotion>
      </ModularAssemblyTransition>
      <footer className="ks-workspace-footer"><span className="ks-status-dot" aria-hidden="true" /><p>{liveArea ? text.publicCareer.readOnly : <>{administrative ? text.administrativeScope : text.publicScope} · {text.noAudit}</>}</p></footer>
    </section></div>
    {record && <RecordInspector record={record} records={records} administrative={administrative} onOperation={openOperation} canGoBack={trail.length > 1} partial={state === "partial"} onNavigate={id => { if (recordById(id, records)) setTrail(previous => [...previous, id]); }} onBack={() => setTrail(previous => previous.slice(0, -1))} onClose={() => setTrail([])} onRestoreSources={restore} />}
    {operation && administrative && <AdministrativePreview value={operation} onClose={() => setOperation(null)} />}
    {loginOpen && <AuthenticationPreview onClose={() => setLoginOpen(false)} onAdministratorPreview={displayName => changeSession({ kind: "administrator-preview", displayName })} onNotice={nextNotice => changeSession({ kind: "visitor" }, nextNotice)} messages={{ invalid: text.messages.KS_AUTH_ERROR, unavailable: text.messages.KS_AUTH_UNAVAILABLE, denied: text.messages.KS_ACCESS_DENIED, expired: text.messages.KS_SESSION_EXPIRED }} />}
  </div>;
}
