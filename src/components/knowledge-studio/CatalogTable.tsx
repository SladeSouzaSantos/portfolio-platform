"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { CatalogRecord, Domain, PreviewState } from "@/data/knowledge-studio-demo";
import { classification, issueCount, queryRecords, type Query } from "@/lib/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";
import { StudioSkeleton, Visibility } from "./StudioParts";

export function CatalogSearch({ value, onChange, maxLength }: { value: string; onChange: (value: string) => void; maxLength?: number }) {
  return <label className="ks-search"><span className="sr-only">{text.search}</span><StudioIcon name="search" /><input type="search" value={value} maxLength={maxLength} placeholder={text.searchPlaceholder} onChange={event => onChange(event.target.value)} /></label>;
}

export function CatalogOrder({ value, onChange }: { value: Query["order"]; onChange: (value: Query["order"]) => void }) {
  return <label><span className="sr-only">{text.order}</span><select aria-label={text.order} value={value} onChange={event => onChange(event.target.value as Query["order"])} className="ks-control">{Object.entries(text.sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}

export function CatalogTableSurface({ caption, children }: { caption: string; children: ReactNode }) {
  return <div className="ks-table-scroll" data-assembly-unit="panel"><table className="ks-table"><caption className="sr-only">{caption}</caption>{children}</table></div>;
}

export function CatalogPagination({ page, pages, size, onPage, onSize }: { page: number; pages: number; size: number; onPage: (page: number) => void; onSize: (size: number) => void }) {
  return <footer className="ks-pagination" data-assembly-unit="panel"><label className="flex items-center gap-ds-sm"><span>{text.pageSize}</span><select aria-label={text.pageSize} value={size} onChange={event => onSize(Number(event.target.value))} className="ks-control">{[5, 10, 20].map(value => <option key={value}>{value}</option>)}</select></label><div className="flex items-center gap-ds-sm"><button type="button" aria-label={text.previous} disabled={page <= 1} onClick={() => onPage(page - 1)} className="ks-icon-button"><span className="rotate-180"><StudioIcon name="arrow" /></span></button><span className="whitespace-nowrap font-mono">{text.page} {page} {text.of} {pages}</span><button type="button" aria-label={text.next} disabled={page >= pages} onClick={() => onPage(page + 1)} className="ks-icon-button"><StudioIcon name="arrow" /></button></div></footer>;
}

interface CatalogTableProps { domain: Domain; records: CatalogRecord[]; administrative: boolean; query: Query; selected: string[]; state: PreviewState; onQuery: (query: Partial<Query>) => void; onSelect: (ids: string[], checked: boolean) => void; onClear: () => void; onInspect: (id: string) => void }
export function CatalogTable({ domain, records, administrative, query, selected, state, onQuery, onSelect, onClear, onInspect }: CatalogTableProps) {
  const { all, filtered, rows, page, pages } = queryRecords(domain, query, records);
  const selectPage = useRef<HTMLInputElement>(null);
  const checked = rows.length > 0 && rows.every(record => selected.includes(record.id));
  const some = rows.some(record => selected.includes(record.id));
  const unavailable = state === "loading" || state === "error" || state === "empty";
  useLayoutEffect(() => { if (selectPage.current) selectPage.current.indeterminate = !checked && some; }, [checked, some]);
  const outside = selected.filter(id => !filtered.some(record => record.id === id)).length;
  return <section aria-label={text.areas[domain]} className="ks-list" aria-busy={state === "loading"}>
    <div className="ks-filters" data-assembly-unit="structure">
      <CatalogSearch value={query.search} onChange={search => onQuery({ search })} />
      <label><span className="sr-only">{text.visibility}</span><select aria-label={text.visibility} value={query.visibility} onChange={event => onQuery({ visibility: event.target.value as Query["visibility"] })} className="ks-control"><option value="all">{text.allVisibilities}</option><option value="public">{text.public}</option>{administrative && <option value="private">{text.private}</option>}</select></label>
      <label><span className="sr-only">{text.quality}</span><select aria-label={text.quality} value={query.quality} onChange={event => onQuery({ quality: event.target.value as Query["quality"] })} className="ks-control"><option value="all">{text.allQuality}</option><option value="incomplete">{text.incompleteOnly}</option></select></label>
      <CatalogOrder value={query.order} onChange={order => onQuery({ order })} />
      {domain === "courses" && <label><span className="sr-only">{text.fields.status}</span><select aria-label={text.fields.status} value={query.courseStatus} onChange={event => onQuery({ courseStatus: event.target.value as Query["courseStatus"] })} className="ks-control"><option value="all">{text.allStatuses}</option><option value="completed">{text.completedOnly}</option></select></label>}
    </div>
    <div className="ks-list-context" data-assembly-unit="structure"><p role="status">{unavailable ? text.preview : `${filtered.length} ${filtered.length === 1 ? text.resultOne : text.results} · ${all.length} ${text.domainTotal}`}</p><button type="button" onClick={onClear} className="ks-text-button">{text.clearFilters}</button></div>
    {domain === "courses" && !unavailable && <p className="ks-footnote ks-course-scope" data-assembly-unit="structure">{all.length} {text.uniqueCourses} · {all.reduce((total, record) => total + (record.domain === "courses" ? record.tracks.length : 0), 0)} {text.trackAssociations}</p>}
    {selected.length > 0 && <div data-assembly-unit="structure" className="ks-selection" role="group" aria-label={text.selection}><p><strong>{selected.length}</strong> {selected.length === 1 ? text.selectedOne : text.selected}{outside > 0 ? ` · ${outside} ${text.outsideFilter}` : ""}</p><div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={selected.length !== 1 || unavailable} onClick={() => onInspect(selected[0])} className="ks-button">{text.inspectSelected}</button><button type="button" onClick={() => onSelect(selected, false)} className="ks-text-button">{text.clearSelection}</button></div></div>}
    {state === "loading" ? <StudioSkeleton /> : state === "error" || state === "empty" ? null : !filtered.length ? <div className="ks-empty" data-assembly-unit="panel"><StudioIcon name="search" className="size-ds-2xl text-muted-foreground" /><h3>{text.messages.KS_EMPTY_FILTER_RESULTS.title}</h3><p>{text.emptyCount}</p><button type="button" onClick={onClear} className="ks-button">{text.clearFilters}</button></div> : <>
      <CatalogTableSurface caption={`${text.areas[domain]} · ${text.domainScope}`}><thead><tr><th scope="col" className="ks-check-cell"><label className="ks-checkbox-target"><input ref={selectPage} type="checkbox" aria-label={text.selectPage} checked={checked} onChange={event => onSelect(rows.map(record => record.id), event.target.checked)} /></label></th><th scope="col" aria-sort={query.order === "nameAsc" ? "ascending" : query.order === "nameDesc" ? "descending" : "none"}><button type="button" className="ks-sort-button" onClick={() => onQuery({ order: query.order === "nameAsc" ? "nameDesc" : "nameAsc" })}>{text.record}<StudioIcon name="chevron" className="size-ds-md" /></button></th><th scope="col" className="ks-secondary-column">{text.classification}</th><th scope="col">{text.visibility}</th><th scope="col" className="ks-secondary-column">{text.evidence}</th><th scope="col">{text.information}</th></tr></thead><tbody>{rows.map(record => <CatalogRow key={record.id} record={record} records={records} selected={selected.includes(record.id)} partial={state === "partial"} onSelect={checked => onSelect([record.id], checked)} onInspect={() => onInspect(record.id)} />)}</tbody></CatalogTableSurface>
      <CatalogPagination page={page} pages={pages} size={query.size} onPage={page => onQuery({ page })} onSize={size => onQuery({ size })} />
    </>}
  </section>;
}
function CatalogRow({ record, records, selected, partial, onSelect, onInspect }: { record: CatalogRecord; records: CatalogRecord[]; selected: boolean; partial: boolean; onSelect: (checked: boolean) => void; onInspect: () => void }) {
  const issues = issueCount(record, records);
  return <tr data-selected={selected}>
    <td className="ks-check-cell"><label className="ks-checkbox-target"><input type="checkbox" aria-label={`${text.selectRecord} ${record.title}`} checked={selected} onChange={event => onSelect(event.target.checked)} /></label></td>
    <td><button type="button" onClick={onInspect} className="ks-record-link" aria-label={`${text.inspect} ${record.title}`}><span className="ks-record-title">{record.title}</span><span className="ks-record-id">{record.id}</span></button><span className="ks-mobile-classification">{classification(record)}{issues > 0 ? ` · ${text.incomplete}` : ""}</span></td>
    <td className="ks-secondary-column">{classification(record)}</td>
    <td><Visibility value={record.visibility} /></td>
    <td className="ks-secondary-column"><span className="text-muted-foreground">{partial ? text.messages.KS_INDICATOR_UNAVAILABLE?.title : record.evidenceIds.length ? `${record.evidenceIds.length} ${record.evidenceIds.length === 1 ? text.sourceOne : text.sourceCount}` : text.noneEvidence}</span></td>
    <td><span className={`ks-quality ${issues ? "text-warning" : "text-muted-foreground"}`}><StudioIcon name={issues ? "info" : "check"} className="size-ds-md" /><span>{issues ? `${text.incomplete} · ${issues}` : text.complete}</span></span></td>
  </tr>;
}
