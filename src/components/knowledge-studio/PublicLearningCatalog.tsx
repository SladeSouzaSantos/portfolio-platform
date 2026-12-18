"use client";

import { useId } from "react";
import {
  publicLearningPath, type PublicLearningArea, type PublicLearningDetail, type PublicLearningPage,
  type PublicLearningQuery, type PublicLearningRelation,
} from "@/contracts/bff/public-learning";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { CatalogOrder, CatalogPagination, CatalogSearch, CatalogTableSurface } from "./CatalogTable";
import { useInspectorDialog } from "./RecordInspector";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";
import { StudioSkeleton } from "./StudioParts";
import { publicCatalogLastPage, usePublicCatalog } from "./usePublicCatalog";

const labels = text.publicLearning;
const missing = text.messages.KS_VALUE_MISSING.title;
const defaultQuery: PublicLearningQuery = { page:1,size:5,q:"",filter:"",tag:"",order:"nameAsc" };
type RelationActions = { canOpen: (type: PublicLearningRelation["type"]) => boolean; open: (type: PublicLearningRelation["type"], id: string) => void };
const messages = (values: Record<string,string>) => new Map(Object.entries(values));
const statuses = messages(labels.statuses), kinds = messages(labels.kinds), bases = messages(labels.bases);

export function PublicLearningCatalog({ area, initialId, completed, relations }: {
  area: PublicLearningArea; initialId?: string; completed?: boolean; relations: RelationActions;
}) {
  const initialQuery = completed && area === "courses" ? { ...defaultQuery,filter:"completed" } : defaultQuery;
  const { query,setQuery,result,previous,details,selection,setSelection,refresh } =
    usePublicCatalog<PublicLearningQuery,PublicLearningPage,PublicLearningDetail>(publicLearningPath(area),initialQuery,initialId);
  const page = result && "data" in result ? result.data : undefined;
  const lastData = previous && "data" in previous ? previous.data : undefined;
  const scope = labels[area];
  const change = (patch: Partial<PublicLearningQuery>) => setQuery(current=>({ ...current,...patch,page:patch.page ?? 1 }));
  return <section aria-label={scope.list} className="ks-list" aria-busy={!result}>
    <div className="ks-filters" data-assembly-unit="structure">
      <CatalogSearch value={query.q} maxLength={100} onChange={q=>change({ q })} />
      <label><span className="sr-only">{scope.filter}</span><select className="ks-control" aria-label={scope.filter} value={query.filter} onChange={event=>change({ filter:event.target.value })}>
        <option value="">{scope.allFilters}</option>{[...new Set([...(lastData?.filters ?? []),query.filter].filter(Boolean))].map(value=>
          <option key={value} value={value}>{(area === "courses" ? statuses : kinds).get(value)}</option>)}
      </select></label>
      <label><span className="sr-only">{scope.tag}</span><select className="ks-control" aria-label={scope.tag} value={query.tag} onChange={event=>change({ tag:event.target.value })}>
        <option value="">{scope.allTags}</option>{[...new Set([...(lastData?.tagOptions ?? []),query.tag].filter(Boolean))].map(value=>
          <option key={value} value={value}>{area === "courses" ? value : bases.get(value)}</option>)}
      </select></label>
      <CatalogOrder value={query.order} onChange={order=>change({ order })} />
    </div>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{page ? `${page.total} ${page.total === 1 ? text.resultOne : text.results} · ${page.catalogTotal} ${page.catalogTotal === 1 ? text.publicCareer.recordOne : text.publicCareer.recordMany}` :
        !result ? previous ? text.publicCareer.updating : text.messages.KS_RECORDS_LOADING.title : null}</p>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" className="ks-text-button" onClick={()=>setQuery({ ...defaultQuery })}>{text.clearFilters}</button><button type="button" className="ks-text-button" onClick={refresh}>{text.publicProjects.refresh}</button></div>
    </div>
    {!result && <StudioSkeleton />}
    {result && "error" in result && <p role="alert" className="ks-notice text-error">{integrationErrorMessage(result.error)}</p>}
    {page && !page.items.length && <div className="ks-empty" data-assembly-unit="panel"><p>{page.catalogTotal ? text.messages.KS_EMPTY_FILTER_RESULTS.title : scope.empty}</p></div>}
    {page && page.items.length > 0 && <>
      <CatalogTableSurface caption={scope.list}>
        <thead><tr><th scope="col" aria-sort={query.order==="idAsc" ? "none" : query.order==="nameAsc" ? "ascending" : "descending"}><button type="button" className="ks-sort-button" onClick={()=>change({order:query.order==="nameAsc" ? "nameDesc" : "nameAsc"})}>{text.record}<StudioIcon name="chevron" className="size-ds-md" /></button></th><th scope="col">{scope.filter}</th><th scope="col" className="ks-secondary-column">{scope.tag}</th>{area === "courses" && <th scope="col">{labels.hours}</th>}</tr></thead>
        <tbody>{page.items.map(item=>{
          const course="provider" in item;
          const subtitle=course ? item.provider : item.category ? labels.categories[item.category] : undefined;
          return <tr key={item.id}>
            <td><button type="button" className="ks-record-link" onClick={()=>setSelection({id:item.id})} aria-label={`${text.inspect} ${item.name}`}><span className="ks-record-title break-words">{item.name}</span>{subtitle && <span className="ks-record-id break-words">{subtitle}</span>}</button></td>
            <td>{course ? item.status ? labels.statuses[item.status] : missing : labels.kinds[item.kind]}</td>
            <td className="ks-secondary-column">{(course ? item.tracks : item.contexts.map(value=>labels.bases[value])).join(" · ") || missing}</td>
            {course && <td>{item.hours === null ? missing : `${item.hours} ${labels.hourUnit}`}</td>}
          </tr>;
        })}</tbody>
      </CatalogTableSurface>
      <CatalogPagination page={page.page} pages={publicCatalogLastPage(page)} size={page.size} onPage={page=>change({page})} onSize={size=>change({size})} />
    </>}
    {selection && <LearningInspector area={area} detail={details && "data" in details ? details.data : undefined}
      error={details && "error" in details ? integrationErrorMessage(details.error) : undefined}
      loading={!details} relations={relations} onClose={()=>setSelection(undefined)} />}
  </section>;
}

function LearningInspector({ area,detail,error,loading,relations,onClose }: {
  area: PublicLearningArea; detail?: PublicLearningDetail; error?: string; loading: boolean; relations: RelationActions; onClose: () => void;
}) {
  const id=useId(),{ dialog,title }=useInspectorDialog(detail?.entry.id ?? "");
  const item=detail?.entry, data=detail?.details;
  return <dialog ref={dialog} className="ks-inspector" aria-labelledby={`${id}-title`} aria-describedby={`${id}-scope`} onCancel={event=>{event.preventDefault();onClose();}}>
    <header className="ks-inspector-header">
      <div className="flex items-center justify-between gap-ds-md"><p className="ks-eyebrow">{text.detailTitle}</p><button type="button" className="ks-icon-button ds-press" aria-label={text.close} onClick={onClose}><StudioIcon name="close" /></button></div>
      <h2 ref={title} id={`${id}-title`} tabIndex={-1}>{item?.name ?? labels[area].list}</h2>
      <p id={`${id}-scope`} className="ks-field-help">{text.publicCareer.readOnly}</p>
    </header>
    <div className="ks-inspector-body" aria-busy={loading}>
      {loading && <p role="status">{text.messages.KS_RECORDS_LOADING.title}</p>}
      {error && <p role="alert" className="ks-notice text-error">{error}</p>}
      {item && data && <StudioMotion identity={item.id}>
        {"provider" in item && "completedOn" in data && <>
          <dl className="ks-fields">
            <div><dt>{labels.provider}</dt><dd>{item.provider}</dd></div>
            <div><dt>{labels.courses.filter}</dt><dd>{item.status ? labels.statuses[item.status] : missing}</dd></div>
            <div><dt>{labels.hours}</dt><dd>{item.hours === null ? missing : `${item.hours} ${labels.hourUnit}`}</dd></div>
            <div><dt>{labels.courses.tag}</dt><dd>{item.tracks.join(" · ") || missing}</dd></div>
            {data.completedOn && <div><dt>{labels.completedOn}</dt><dd>{data.completedOn}</dd></div>}
            {data.certificateTitle && <div><dt>{labels.certificate}</dt><dd>{data.certificateTitle}</dd></div>}
          </dl>
          {data.evidenceLabel && <section className="ks-detail-section"><h3>{labels.evidence}</h3>{data.evidenceUrl ?
            <a className="ks-text-button" href={data.evidenceUrl} rel="noreferrer">{data.evidenceLabel}</a> : <p>{data.evidenceLabel}</p>}</section>}
        </>}
        {"kind" in item && "relations" in data && <>
          <dl className="ks-fields">
            <div><dt>{labels.competencies.filter}</dt><dd>{labels.kinds[item.kind]}</dd></div>
            {item.category && <div><dt>{labels.category}</dt><dd>{labels.categories[item.category]}</dd></div>}
          </dl>
          <p className="ks-field-help">{labels.contextHelp}</p>
          {data.relations.length > 0 && <section className="ks-detail-section"><h3>{labels.relations}</h3><ul className="ks-relation-list">{data.relations.map(relation=>{
            const content=<span><span className="ks-record-id">{text.areas[relation.type]} · {labels.bases[relation.basis]}</span><strong>{relation.name}</strong></span>;
            return <li key={`${relation.type}:${relation.id}:${relation.basis}`}>{relations.canOpen(relation.type) ?
              <button type="button" onClick={()=>{onClose();relations.open(relation.type,relation.id);}}>{content}<StudioIcon name="arrow" /></button> :
              <div className="ks-missing-relation">{content}</div>}</li>;
          })}</ul></section>}
        </>}
      </StudioMotion>}
    </div>
    <footer className="ks-inspector-footer"><span className="ks-badge">{text.publicProjects.devBadge}</span><button type="button" className="ks-button" onClick={onClose}>{text.close}</button></footer>
  </dialog>;
}
