"use client";

import { useId } from "react";
import type { PublicCareerArea, PublicCareerDetail } from "@/contracts/bff/public-career";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { useInspectorDialog } from "./RecordInspector";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";

export function PublicCareerInspector({ area, detail, loading, error, onProject, onClose }: {
  area: PublicCareerArea; detail?: PublicCareerDetail; loading: boolean; error?: string;
  onProject?: (id: string) => void; onClose: () => void;
}) {
  const id = useId(), { dialog, title } = useInspectorDialog(detail?.entry.id ?? "");
  const labels = text.publicCareer, scope = labels[area], item = detail?.entry;
  const missing = text.messages.KS_VALUE_MISSING.title;
  return <dialog ref={dialog} className="ks-inspector" aria-labelledby={`${id}-title`} aria-describedby={`${id}-scope`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ks-inspector-header">
      <div className="flex items-center justify-between gap-ds-md"><p className="ks-eyebrow">{text.detailTitle}</p><button type="button" className="ks-icon-button ds-press" onClick={onClose} aria-label={text.close}><StudioIcon name="close" /></button></div>
      {item && <p className="ks-record-id">{item.organization}</p>}
      <h2 ref={title} tabIndex={-1} id={`${id}-title`}>{item?.title ?? text.areas[area]}</h2>
      <p id={`${id}-scope`} className="ks-field-help">{labels.readOnly}</p>
    </header>
    <div className="ks-inspector-body" aria-busy={loading}>
      {loading && <p role="status">{text.messages.KS_RECORDS_LOADING.title}</p>}
      {error && <p role="alert" className="ks-notice text-error">{error}</p>}
      {detail && item && <StudioMotion identity={item.id}>
        <dl className="ks-fields">
          {area === "experiences" ? <>
            <div><dt>{labels.startMonth}</dt><dd>{item.startPeriod ?? missing}</dd></div>
            <div><dt>{labels.endMonth}</dt><dd>{item.endPeriod ?? missing}</dd></div>
            {item.currentAsOf && <div><dt>{labels.currentAsOf}</dt><dd>{item.currentAsOf}</dd></div>}
            <div><dt>{scope.filter}</dt><dd>{item.areas.join(" · ") || missing}</dd></div>
          </> : <>
            <div><dt>{labels.level}</dt><dd>{item.category ?? missing}</dd></div>
            <div><dt>{scope.filter}</dt><dd>{item.status ? labels.statuses[item.status] : missing}</dd></div>
            {item.endPeriod && <div><dt>{labels.completedAt}</dt><dd>{item.endPeriod}</dd></div>}
            {item.expectedWindow && <div><dt>{labels.expectedWindow}</dt><dd>{item.expectedWindow}</dd></div>}
          </>}
          <div><dt>{scope.tags}</dt><dd>{item.tags.join(" · ") || missing}</dd></div>
        </dl>
        {area === "education" && item.tags.length > 0 && <p className="ks-field-help">{labels.associationHelp}</p>}
        {detail.descriptions.length > 0 && <section className="ks-detail-section"><h3>{labels.descriptions}</h3><ul className="ks-bullets">{detail.descriptions.map(description => <li key={description}>{description}</li>)}</ul></section>}
        {detail.projects.length > 0 && <section className="ks-detail-section"><h3>{labels.projects}</h3><ul className="ks-relation-list">{detail.projects.map(project => <li key={project.id}>{onProject ?
          <button type="button" onClick={() => { onClose(); onProject(project.id); }}><strong>{project.name}</strong><StudioIcon name="arrow" /></button> :
          <div className="ks-missing-relation"><strong>{project.name}</strong></div>}</li>)}</ul></section>}
      </StudioMotion>}
    </div>
    <footer className="ks-inspector-footer"><span className="ks-badge">{text.publicProjects.devBadge}</span><button type="button" className="ks-button" onClick={onClose}>{text.close}</button></footer>
  </dialog>;
}
