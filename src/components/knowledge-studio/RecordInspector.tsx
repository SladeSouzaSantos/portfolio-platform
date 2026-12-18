"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { type CatalogRecord } from "@/data/knowledge-studio-demo";
import type { PublicProjectDetail } from "@/contracts/bff/public-project-details";
import { recordById, recordFields, references, snapshotComparison } from "@/lib/knowledge-studio-demo";
import type { AdministrativeOperation } from "@/lib/access-presentation";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { DatumValue, Visibility } from "./StudioParts";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";

const tabs = ["overview", "relations", "governance"] as const;
type Tab = typeof tabs[number];
export function useInspectorDialog(focusKey: string) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = dialog.current, origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element) return;
    element.showModal(); title.current?.focus({ preventScroll: true });
    return () => { element.close(); if (origin?.isConnected) origin.focus({ preventScroll: true }); };
  }, []);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [focusKey]);
  return { dialog, title };
}

export function RecordInspector({ record, records, administrative, onOperation, canGoBack, partial, onNavigate, onBack, onClose, onRestoreSources }: { record: CatalogRecord; records: CatalogRecord[]; administrative: boolean; onOperation: (type: AdministrativeOperation, id: string) => void; canGoBack: boolean; partial: boolean; onNavigate: (id: string) => void; onBack: () => void; onClose: () => void; onRestoreSources: () => void }) {
  const { dialog, title } = useInspectorDialog(record.id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]), id = useId();
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = (target: string) => { setTab("overview"); onNavigate(target); };
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault(); setTab(tabs[next]); tabRefs.current[next]?.focus();
  }
  const incoming = records.filter(item => references(item).some(reference => reference.target === record.id));
  return <dialog ref={dialog} className="ks-inspector" aria-labelledby={`${id}-title`} aria-describedby={`${id}-scope`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ks-inspector-header"><div className="flex items-center justify-between gap-ds-md"><p className="ks-eyebrow">{text.detailTitle}</p><button type="button" className="ks-icon-button ds-press" onClick={onClose} aria-label={text.close}><StudioIcon name="close" /></button></div>{canGoBack && <button type="button" className="ks-text-button ks-back" onClick={() => { setTab("overview"); onBack(); }}><StudioIcon name="arrow" className="rotate-180" />{text.back}</button>}<p className="ks-record-id">{record.id} / {text.areas[record.domain]}</p><h2 ref={title} tabIndex={-1} id={`${id}-title`}>{record.title}</h2><p id={`${id}-scope`} className="ks-field-help">{text.detailReadonly}</p></header>
    <div role="tablist" aria-label={text.detailTitle} className="ks-tabs">{tabs.map((value, index) => <button type="button" key={value} ref={element => { tabRefs.current[index] = element; }} role="tab" id={`${id}-${value}`} aria-selected={tab === value} aria-controls={`${id}-panel`} tabIndex={tab === value ? 0 : -1} onKeyDown={event => onTabKey(event, index)} onClick={() => setTab(value)}>{text.tabs[value]}</button>)}</div>
    <div className="ks-inspector-body"><StudioMotion identity={`${record.id}-${tab}`}><section role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
      {tab === "overview" && <><p className="ks-summary">{record.summary}</p><dl className="ks-fields">{recordFields(record).map(field => <div key={field.key}><dt>{text.fields[field.key]}</dt><dd><DatumValue value={field.value} /></dd></div>)}</dl>{record.domain === "experiences" && <ul className="ks-bullets">{record.responsibilities.map(item => <li key={item}>{item}</li>)}</ul>}{record.domain === "education" && <section className="ks-detail-section"><h3>{text.components}</h3>{record.components.length ? <ul className="ks-component-list">{record.components.map(item => <li key={item.title}><span>{item.title}</span><span className="ks-badge">{item.status}</span></li>)}</ul> : <p>{text.emptyComponents}</p>}</section>}{record.domain === "snapshots" && <div className="ks-inline-note"><StudioIcon name="info" /><div><p>{snapshotComparison(record)}</p><p className="ks-field-help">{text.snapshotNoClaim}</p></div></div>}{record.domain === "sources" && <p className="ks-footnote">{text.sourceMeta}</p>}{record.domain === "skills" && <p className="ks-footnote">{text.associationHelp}</p>}</>}
      {tab === "relations" && <>{!administrative && <p className="ks-field-help">{text.publicRelations}</p>}<RelationList records={records} title={text.related} items={record.relations} onNavigate={navigate} /><section className="ks-detail-section"><h3>{text.references}</h3>{partial ? <div className="ks-inline-note" role="status"><StudioIcon name="info" /><div><p>{text.messages.KS_RELATIONSHIPS_ERROR.title}</p><p className="ks-field-help">{text.partialHelp}</p><button type="button" onClick={onRestoreSources} className="ks-text-button">{text.retrySources}</button></div></div> : <><RelationList records={records} items={record.evidenceIds.map(target => ({ target, label: text.evidence }))} onNavigate={navigate} /><p className="ks-footnote">{text.verificationHelp}</p></>}</section><RelationList records={records} title={text.incoming} items={incoming.map(item => ({ target: item.id, label: text.areas[item.domain] }))} onNavigate={navigate} /></>}
      {tab === "governance" && <><section className="ks-detail-section"><h3>{text.visibility}</h3><Visibility value={record.visibility} /><p className="ks-field-help">{text.visibilityHelp}</p></section><section className="ks-detail-section"><h3>{text.catalogHealth}</h3><p>{record.domain === "snapshots" ? text.messages.KS_SNAPSHOT_INTEGRITY_UNKNOWN.message : text.contextHelp}</p><p className="ks-field-help">{record.domain === "sources" ? text.verificationHelp : text.associationHelp}</p></section><section className="ks-detail-section"><h3>{text.rag}</h3><DatumValue value={{ state: "unknown" }} /><p className="ks-field-help">{text.ragHelp}</p></section><p className="ks-footnote">{text.noAudit}</p><p className="ks-footnote">{text.writeHelp}</p></>}
    </section></StudioMotion></div>
    {administrative && <div className="ks-record-actions"><button type="button" className="ks-button" onClick={() => onOperation("update", record.id)}>{text.administration.edit}</button><button type="button" className="ks-button text-error" onClick={() => onOperation("delete", record.id)}>{text.administration.delete}</button><details className="ks-operation-options"><summary>{text.administration.more}</summary><div>{(["visibility", "publish", "synchronize"] as const).map(type => <button type="button" key={type} className="ks-text-button" onClick={() => onOperation(type, record.id)}>{text.administration.operations[type]}</button>)}</div></details></div>}
    <footer className="ks-inspector-footer"><span className="ks-badge">{text.local}</span><button type="button" className="ks-button" onClick={onClose}>{text.close}</button></footer>
  </dialog>;
}
export function PublicProjectInspector({ project, loading, error, onClose }: {
  project?: PublicProjectDetail; loading: boolean; error?: string; onClose: () => void;
}) {
  const id = useId(), { dialog, title } = useInspectorDialog(project?.id ?? "");
  const labels = text.publicProjects;
  const missing = text.messages.KS_VALUE_MISSING.title;
  return <dialog ref={dialog} className="ks-inspector" aria-labelledby={`${id}-title`} aria-describedby={`${id}-scope`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ks-inspector-header">
      <div className="flex items-center justify-between gap-ds-md"><p className="ks-eyebrow">{text.detailTitle}</p><button type="button" className="ks-icon-button ds-press" onClick={onClose} aria-label={text.close}><StudioIcon name="close" /></button></div>
      {project && <p className="ks-record-id">{project.id} / {text.areas.projects}</p>}
      <h2 ref={title} tabIndex={-1} id={`${id}-title`}>{project?.name ?? text.areas.projects}</h2>
      <p id={`${id}-scope`} className="ks-field-help">{labels.readOnly}</p>
    </header>
    <div className="ks-inspector-body" aria-busy={loading}>
      {loading && <p role="status">{text.messages.KS_RECORDS_LOADING.title}</p>}
      {error && <p role="alert" className="ks-notice text-error">{error}</p>}
      {project && <StudioMotion identity={project.id}>
        {project.summary && <p className="ks-summary">{project.summary}</p>}
        <dl className="ks-fields">
          <div><dt>{labels.nature}</dt><dd>{project.nature ? labels.natures[project.nature] : missing}</dd></div>
          <div><dt>{labels.applicationType}</dt><dd>{project.applicationType ?? missing}</dd></div>
          <div><dt>{labels.technologies}</dt><dd>{project.technologies.length ? project.technologies.join(" · ") : missing}</dd></div>
        </dl>
        {project.technicalSummary && <section className="ks-detail-section"><h3>{labels.technicalSummary}</h3><p className="whitespace-pre-wrap">{project.technicalSummary}</p></section>}
        {(project.repositoryUrl || project.demoUrl) && <section className="ks-detail-section"><h3>{labels.links}</h3><ul className="ks-bullets">
          {project.repositoryUrl && <li><a className="ks-text-button" href={project.repositoryUrl} rel="noreferrer">{labels.repository}</a></li>}
          {project.demoUrl && <li><a className="ks-text-button" href={project.demoUrl} rel="noreferrer">{labels.demo}</a></li>}
        </ul></section>}
      </StudioMotion>}
    </div>
    <footer className="ks-inspector-footer"><span className="ks-badge">{labels.devBadge}</span><button type="button" className="ks-button" onClick={onClose}>{text.close}</button></footer>
  </dialog>;
}

function RelationList({ title, items, records, onNavigate }: { title?: string; records: CatalogRecord[]; items: { target: string; label: string }[]; onNavigate: (id: string) => void }) {
  return <section className="ks-detail-section">{title && <h3>{title}</h3>}{!items.length ? <p className="ks-field-help">{text.emptyRelations}</p> : <ul className="ks-relations">{items.map((item, index) => { const target = recordById(item.target, records); return <li key={`${item.target}-${index}`}>{target ? <button type="button" onClick={() => onNavigate(target.id)}><span><span className="ks-record-id">{item.label} / {target.id}</span><strong>{target.title}</strong></span><StudioIcon name="arrow" /></button> : <div className="ks-missing-relation"><StudioIcon name="info" /><span>{item.target}<span className="ks-field-help">{text.unavailableRelation}</span></span></div>}</li>; })}</ul>}</section>;
}
