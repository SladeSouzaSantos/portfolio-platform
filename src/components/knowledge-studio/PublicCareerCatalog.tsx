"use client";

import { publicCareerPath, type PublicCareerArea, type PublicCareerDetail, type PublicCareerPage, type PublicCareerQuery } from "@/contracts/bff/public-career";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { CatalogOrder, CatalogPagination, CatalogSearch, CatalogTableSurface } from "./CatalogTable";
import { PublicCareerInspector } from "./PublicCareerInspector";
import { StudioIcon } from "./StudioIcon";
import { StudioSkeleton } from "./StudioParts";
import { publicCatalogLastPage, usePublicCatalog } from "./usePublicCatalog";

const labels = text.publicCareer;
const missing = text.messages.KS_VALUE_MISSING.title;
const defaultQuery: PublicCareerQuery = { page: 1, size: 5, q: "", filter: "", tag: "", order: "nameAsc" };

export function PublicCareerCatalog({ area, onProject, initialId }: {
  area: PublicCareerArea; onProject?: (id: string) => void; initialId?: string;
}) {
  const { query, setQuery, selection, setSelection, result, previous, details, refresh } =
    usePublicCatalog<PublicCareerQuery, PublicCareerPage, PublicCareerDetail>(publicCareerPath(area), defaultQuery, initialId);
  const page = result && "data" in result ? result.data : undefined;
  const lastData = previous && "data" in previous ? previous.data : undefined;
  const scope = labels[area];
  const statuses = new Map(Object.entries(labels.statuses));
  function change(patch: Partial<PublicCareerQuery>) {
    setQuery(current => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }
  return <section aria-label={scope.list} className="ks-list" aria-busy={!result}>
    <div className="ks-filters" data-assembly-unit="structure">
      <CatalogSearch value={query.q} maxLength={100} onChange={q => change({ q })} />
      <label><span className="sr-only">{scope.filter}</span><select className="ks-control" aria-label={scope.filter} value={query.filter} onChange={event => change({ filter: event.target.value })}>
        <option value="">{scope.allFilters}</option>{[...new Set([...(lastData?.filters ?? []), query.filter].filter(Boolean))].map(value =>
          <option key={value} value={value}>{area === "education" ? statuses.get(value) : value}</option>)}
      </select></label>
      <label><span className="sr-only">{scope.tags}</span><select className="ks-control" aria-label={scope.tags} value={query.tag} onChange={event => change({ tag: event.target.value })}>
        <option value="">{scope.allTags}</option>{[...new Set([...(lastData?.tagOptions ?? []), query.tag].filter(Boolean))].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <CatalogOrder value={query.order} onChange={order => change({ order })} />
    </div>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{page ? `${page.total} ${page.total === 1 ? text.resultOne : text.results} · ${page.catalogTotal} ${page.catalogTotal === 1 ? labels.recordOne : labels.recordMany}` :
        !result ? (previous ? labels.updating : text.messages.KS_RECORDS_LOADING.title) : null}</p>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" className="ks-text-button" onClick={() => setQuery({ ...defaultQuery })}>{text.clearFilters}</button><button type="button" className="ks-text-button" onClick={refresh}>{text.publicProjects.refresh}</button></div>
    </div>
    {!result && <StudioSkeleton />}
    {result && "error" in result && <p role="alert" className="ks-notice text-error">{integrationErrorMessage(result.error)}</p>}
    {page && !page.items.length && <div className="ks-empty" data-assembly-unit="panel"><p>{page.catalogTotal ? text.messages.KS_EMPTY_FILTER_RESULTS.title : scope.empty}</p></div>}
    {page && page.items.length > 0 && <>
      <CatalogTableSurface caption={scope.list}>
        <thead><tr><th scope="col" aria-sort={query.order === "idAsc" ? "none" : query.order === "nameAsc" ? "ascending" : "descending"}><button type="button" className="ks-sort-button" onClick={() => change({ order: query.order === "nameAsc" ? "nameDesc" : "nameAsc" })}>{text.record}<StudioIcon name="chevron" className="size-ds-md" /></button></th><th scope="col" className="ks-secondary-column">{scope.filter}</th><th scope="col" className="ks-secondary-column">{scope.tags}</th><th scope="col">{labels.period}</th></tr></thead>
        <tbody>{page.items.map(item => {
          const classification = area === "experiences" ? item.areas.join(" · ") : [item.category, item.status && labels.statuses[item.status]].filter(Boolean).join(" · ");
          return <tr key={item.id}>
            <td><button type="button" className="ks-record-link" onClick={() => setSelection({ id: item.id })} aria-label={`${text.inspect} ${item.title}`}><span className="ks-record-title break-words">{item.title}</span><span className="ks-record-id break-words">{item.organization}</span></button>{classification && <span className="ks-mobile-classification">{classification}</span>}</td>
            <td className="ks-secondary-column">{classification || missing}</td>
            <td className="ks-secondary-column">{item.tags.join(" · ") || missing}</td>
            <td>{area === "education" ? item.endPeriod ?? item.expectedWindow ?? missing : [item.startPeriod, item.endPeriod].filter(Boolean).join(" – ") || missing}</td>
          </tr>;
        })}</tbody>
      </CatalogTableSurface>
      <CatalogPagination page={page.page} pages={publicCatalogLastPage(page)} size={page.size} onPage={page => change({ page })} onSize={size => change({ size })} />
    </>}
    {selection && <PublicCareerInspector area={area} detail={details && "data" in details ? details.data : undefined}
      error={details && "error" in details ? integrationErrorMessage(details.error) : undefined}
      loading={!details} onProject={onProject} onClose={() => setSelection(undefined)} />}
  </section>;
}
