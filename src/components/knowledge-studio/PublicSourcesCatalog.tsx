"use client";

import { useId } from "react";
import {
  publicSourcePath, sourceClasses, sourceOwners, type PublicSourceDetail,
  type PublicSourcePage, type PublicSourceQuery, type PublicSourceRelation,
} from "@/contracts/bff/public-sources";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { CatalogOrder, CatalogPagination, CatalogSearch, CatalogTableSurface } from "./CatalogTable";
import { useInspectorDialog } from "./RecordInspector";
import { StudioIcon } from "./StudioIcon";
import { StudioMotion } from "./StudioMotion";
import { StudioSkeleton } from "./StudioParts";
import { publicCatalogLastPage, usePublicCatalog } from "./usePublicCatalog";

const labels = text.publicSources;
const defaultQuery: PublicSourceQuery = { page: 1, size: 5, q: "", filter: "", tag: "", order: "nameAsc" };
type RelationActions = {
  canOpen: (type: PublicSourceRelation["type"]) => boolean;
  open: (type: PublicSourceRelation["type"], id: string) => void;
};

export function PublicSourcesCatalog({ relations }: { relations: RelationActions }) {
  const { query, setQuery, result, previous, selection, setSelection, details, refresh } =
    usePublicCatalog<PublicSourceQuery, PublicSourcePage, PublicSourceDetail>(publicSourcePath, defaultQuery);
  const page = result && "data" in result ? result.data : undefined;
  const lastData = previous && "data" in previous ? previous.data : undefined;
  const change = (patch: Partial<PublicSourceQuery>) => setQuery(current => ({ ...current, ...patch, page: patch.page ?? 1 }));
  return <section aria-label={labels.list} className="ks-list" aria-busy={!result}>
    <div className="ks-filters" data-assembly-unit="structure">
      <CatalogSearch value={query.q} maxLength={100} onChange={q => change({ q })} />
      <label><span className="sr-only">{labels.classification}</span><select className="ks-control" value={query.filter} onChange={event => change({ filter: event.target.value })}>
        <option value="">{labels.allClasses}</option>
        {sourceClasses.filter(value => value === query.filter || lastData?.classifications.includes(value)).map(value =>
          <option key={value} value={value}>{labels.classes[value]}</option>)}
      </select></label>
      <label><span className="sr-only">{labels.owner}</span><select className="ks-control" value={query.tag} onChange={event => change({ tag: event.target.value })}>
        <option value="">{labels.allOwners}</option>
        {sourceOwners.filter(value => value === query.tag || lastData?.owners.includes(value)).map(value =>
          <option key={value} value={value}>{text.areas[value]}</option>)}
      </select></label>
      <CatalogOrder value={query.order} onChange={order => change({ order })} />
    </div>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{page ? `${page.total} ${page.total === 1 ? text.resultOne : text.results} · ${page.catalogTotal} ${page.catalogTotal === 1 ? text.publicCareer.recordOne : text.publicCareer.recordMany}` :
        !result ? previous ? text.publicCareer.updating : text.messages.KS_RECORDS_LOADING.title : null}</p>
      <div className="flex flex-wrap gap-ds-sm">
        <button type="button" className="ks-text-button" onClick={() => setQuery({ ...defaultQuery })}>{text.clearFilters}</button>
        <button type="button" className="ks-text-button" onClick={refresh}>{text.publicProjects.refresh}</button>
      </div>
    </div>
    {!result && <StudioSkeleton />}
    {result && "error" in result && <p role="alert" className="ks-notice text-error">{integrationErrorMessage(result.error)}</p>}
    {page && !page.items.length && <div className="ks-empty" data-assembly-unit="panel"><p>{page.catalogTotal ? text.messages.KS_EMPTY_FILTER_RESULTS.title : labels.empty}</p></div>}
    {page && page.items.length > 0 && <>
      <CatalogTableSurface caption={labels.list}>
        <thead><tr><th scope="col" aria-sort={query.order === "idAsc" ? "none" : query.order === "nameAsc" ? "ascending" : "descending"}>
          <button type="button" className="ks-sort-button" onClick={() => change({ order: query.order === "nameAsc" ? "nameDesc" : "nameAsc" })}>{text.record}<StudioIcon name="chevron" className="size-ds-md" /></button>
        </th><th scope="col">{labels.classification}</th><th scope="col" className="ks-secondary-column">{labels.owner}</th></tr></thead>
        <tbody>{page.items.map(item => <tr key={item.id}>
          <td><button type="button" className="ks-record-link" aria-label={`${text.inspect} ${item.title}`} onClick={() => setSelection({ id: item.id })}>
            <span className="ks-record-title break-words">{item.title}</span>
            <span className="ks-record-id">{labels.types[item.originType]}</span>
          </button></td>
          <td>{labels.classes[item.classification]}</td>
          <td className="ks-secondary-column">{text.areas[item.ownerType]}</td>
        </tr>)}</tbody>
      </CatalogTableSurface>
      <CatalogPagination page={page.page} pages={publicCatalogLastPage(page)} size={page.size} onPage={page => change({ page })} onSize={size => change({ size })} />
    </>}
    {selection && <SourceInspector detail={details && "data" in details ? details.data : undefined}
      error={details && "error" in details ? integrationErrorMessage(details.error) : undefined}
      loading={!details} relations={relations} onClose={() => setSelection(undefined)} />}
  </section>;
}

function SourceInspector({ detail, error, loading, relations, onClose }: {
  detail?: PublicSourceDetail; error?: string; loading: boolean; relations: RelationActions; onClose: () => void;
}) {
  const id = useId();
  const { dialog, title } = useInspectorDialog(detail?.entry.id ?? "");
  const item = detail?.entry;
  return <dialog ref={dialog} className="ks-inspector" aria-labelledby={`${id}-title`} aria-describedby={`${id}-scope`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ks-inspector-header">
      <div className="flex items-center justify-between gap-ds-md"><p className="ks-eyebrow">{text.detailTitle}</p><button type="button" className="ks-icon-button ds-press" aria-label={text.close} onClick={onClose}><StudioIcon name="close" /></button></div>
      <h2 ref={title} id={`${id}-title`} tabIndex={-1}>{item?.title ?? labels.list}</h2>
      <p id={`${id}-scope`} className="ks-field-help">{item ? labels.classHelp[item.classification] : text.publicCareer.readOnly}</p>
    </header>
    <div className="ks-inspector-body" aria-busy={loading}>
      {loading && <p role="status">{text.messages.KS_RECORDS_LOADING.title}</p>}
      {error && <p role="alert" className="ks-notice text-error">{error}</p>}
      {item && detail && <StudioMotion identity={item.id}>
        <dl className="ks-fields">
          <div><dt>{labels.classification}</dt><dd>{labels.classes[item.classification]}</dd></div>
          <div><dt>{labels.type}</dt><dd>{labels.types[item.originType]}</dd></div>
          <div><dt>{labels.owner}</dt><dd>{text.areas[item.ownerType]}</dd></div>
        </dl>
        {item.summary && <section className="ks-detail-section"><h3>{labels.summary}</h3><p className="break-words">{item.summary}</p></section>}
        {detail.url && <section className="ks-detail-section"><h3>{labels.link}</h3><a className="ks-text-button" href={detail.url} rel="noreferrer">{labels.openLink}</a></section>}
        {detail.relations.length > 0 && <section className="ks-detail-section"><h3>{labels.relations}</h3><ul className="ks-relation-list">
          {detail.relations.map(relation => {
            const area = relation.type === "competencies" ? "skills" : relation.type;
            const content = <span><span className="ks-record-id">{text.areas[area]}</span><strong>{relation.name}</strong></span>;
            return <li key={`${relation.type}:${relation.id}`}>{relations.canOpen(relation.type) ?
              <button type="button" onClick={() => { onClose(); relations.open(relation.type, relation.id); }}>{content}<StudioIcon name="arrow" /></button> :
              <div className="ks-missing-relation">{content}</div>}</li>;
          })}
        </ul></section>}
      </StudioMotion>}
    </div>
    <footer className="ks-inspector-footer"><span className="ks-badge">{text.publicProjects.devBadge}</span><button type="button" className="ks-button" onClick={onClose}>{text.close}</button></footer>
  </dialog>;
}
