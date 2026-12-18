"use client";

import { useEffect, useState } from "react";
import { publicProjectsMaxPage } from "@/contracts/bff/public-projects";
import {
  publicProjectDetailsPath, publicProjectNatures,
  type PublicProjectDetail, type PublicProjectDetailsPage, type PublicProjectQuery, type PublicProjectSummary,
} from "@/contracts/bff/public-project-details";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { CatalogOrder, CatalogPagination, CatalogSearch, CatalogTableSurface } from "./CatalogTable";
import { PublicProjectInspector } from "./RecordInspector";
import { StudioIcon } from "./StudioIcon";
import { StudioSkeleton } from "./StudioParts";

const labels = text.publicProjects;
const defaultQuery: PublicProjectQuery = { page: 1, size: 5, q: "", nature: "", technology: "", quality: "all", order: "nameAsc" };
type ResponseData<T> = { data: T } | { error: unknown };
type Selection = { id: string };
const lastPage = ({ size, total }: PublicProjectDetailsPage) => Math.max(1, Math.min(publicProjectsMaxPage, Math.ceil(total / size)));
const incomplete = (item: PublicProjectSummary) => !item.summary || !item.nature || item.nature === "unknown" ||
  !item.applicationType || item.technologies.length === 0;

async function read<T>(parameters: Record<string, string>, signal: AbortSignal): Promise<ResponseData<T>> {
  try {
    const response = await fetch(`${publicProjectDetailsPath}?${new URLSearchParams(parameters)}`, {
      signal, cache: "no-store", redirect: "error", credentials: "omit",
    });
    if (response.ok) return { data: await response.json() as T };
    return { error: (await response.json().catch(() => null))?.code };
  } catch {
    return { error: "UPSTREAM_UNAVAILABLE" };
  }
}

export function PublicProjectCatalog() {
  const [query, setQuery] = useState<PublicProjectQuery>(defaultQuery);
  const [list, setList] = useState<{ key: PublicProjectQuery; response: ResponseData<PublicProjectDetailsPage> }>();
  const [selection, setSelection] = useState<Selection>();
  const [detail, setDetail] = useState<{ key: Selection; response: ResponseData<PublicProjectDetail> }>();
  const result = list?.key === query ? list.response : undefined;
  const page = result && "data" in result ? result.data : undefined;
  const details = detail?.key === selection ? detail?.response : undefined;
  const technologyOptions = list && "data" in list.response ? list.response.data.technologyOptions : [];

  useEffect(() => {
    const controller = new AbortController();
    void read<PublicProjectDetailsPage>({ ...query, page: String(query.page), size: String(query.size) }, controller.signal)
      .then(response => {
        if (controller.signal.aborted) return;
        if ("data" in response && response.data.page > lastPage(response.data)) {
          setQuery(current => current === query ? { ...current, page: lastPage(response.data) } : current);
        } else setList({ key: query, response });
      });
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    if (!selection) return;
    const controller = new AbortController();
    void read<PublicProjectDetail>({ id: selection.id }, controller.signal).then(response => {
      if (!controller.signal.aborted) setDetail({ key: selection, response });
    });
    return () => controller.abort();
  }, [selection]);

  function refresh() {
    setQuery(current => ({ ...current }));
    setSelection(current => current ? { ...current } : current);
  }
  useEffect(() => {
    function restore(event: PageTransitionEvent) { if (event.persisted) refresh(); }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  function filter(patch: Partial<PublicProjectQuery>) {
    setQuery(current => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  return <section aria-label={labels.list} className="ks-list" aria-busy={!result}>
    <div className="ks-filters" data-assembly-unit="structure">
      <CatalogSearch value={query.q} maxLength={100} onChange={q => filter({ q })} />
      <label><span className="sr-only">{labels.nature}</span><select aria-label={labels.nature} value={query.nature} className="ks-control" onChange={event => filter({ nature: publicProjectNatures.find(nature => nature === event.target.value) ?? "" })}><option value="">{labels.allNatures}</option>{publicProjectNatures.map(nature => <option value={nature} key={nature}>{labels.natures[nature]}</option>)}</select></label>
      <label><span className="sr-only">{labels.technologies}</span><select aria-label={labels.technologies} value={query.technology} className="ks-control" onChange={event => filter({ technology: event.target.value })}><option value="">{labels.allTechnologies}</option>{query.technology && !technologyOptions.includes(query.technology) && <option>{query.technology}</option>}{technologyOptions.map(name => <option key={name}>{name}</option>)}</select></label>
      <label><span className="sr-only">{text.quality}</span><select aria-label={text.quality} value={query.quality} className="ks-control" onChange={event => filter({ quality: event.target.value === "incomplete" ? "incomplete" : "all" })}><option value="all">{text.allQuality}</option><option value="incomplete">{labels.incompleteOnly}</option></select></label>
      <CatalogOrder value={query.order} onChange={order => filter({ order })} />
    </div>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{page ? `${page.total} ${page.total === 1 ? text.resultOne : text.results} · ${page.catalogTotal} ${page.catalogTotal === 1 ? labels.projectOne : labels.projectMany}` :
        !result ? (list ? labels.updating : text.messages.KS_RECORDS_LOADING.title) : null}</p>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" className="ks-text-button" onClick={() => setQuery({ ...defaultQuery })}>{text.clearFilters}</button><button type="button" className="ks-text-button" onClick={refresh}>{labels.refresh}</button></div>
    </div>
    {!result && <StudioSkeleton />}
    {result && "error" in result && <p role="alert" className="ks-notice text-error">{integrationErrorMessage(result.error)}</p>}
    {page && !page.items.length && <div className="ks-empty" data-assembly-unit="panel"><p>{page.catalogTotal ? text.messages.KS_EMPTY_FILTER_RESULTS.title : labels.empty}</p></div>}
    {page && page.items.length > 0 && <>
      <CatalogTableSurface caption={labels.list}>
        <thead><tr><th scope="col" aria-sort={query.order === "idAsc" ? "none" : query.order === "nameAsc" ? "ascending" : "descending"}><button type="button" className="ks-sort-button" onClick={() => filter({ order: query.order === "nameAsc" ? "nameDesc" : "nameAsc" })}>{text.record}<StudioIcon name="chevron" className="size-ds-md" /></button></th><th scope="col" className="ks-secondary-column">{text.classification}</th><th scope="col" className="ks-secondary-column">{labels.technologies}</th><th scope="col">{text.information}</th></tr></thead>
        <tbody>{page.items.map(item => {
          const classification = [item.nature && labels.natures[item.nature], item.applicationType].filter(Boolean).join(" · ");
          return <tr key={item.id}>
            <td><button type="button" className="ks-record-link" onClick={() => setSelection({ id: item.id })} aria-label={`${text.inspect} ${item.name}`}><span className="ks-record-title break-words">{item.name}</span><span className="ks-record-id break-all">{item.id}</span></button>
              {classification && <span className="ks-mobile-classification">{classification}</span>}{item.summary && <p className="ks-field-help break-words">{item.summary}</p>}</td>
            <td className="ks-secondary-column">{classification || text.messages.KS_VALUE_MISSING.title}</td>
            <td className="ks-secondary-column">{item.technologies.join(" · ") || text.messages.KS_VALUE_MISSING.title}</td>
            <td><span className={`ks-quality ${incomplete(item) ? "text-warning" : "text-muted-foreground"}`}><StudioIcon name={incomplete(item) ? "info" : "check"} className="size-ds-md" />{incomplete(item) ? labels.incomplete : labels.complete}</span></td>
          </tr>;
        })}</tbody>
      </CatalogTableSurface>
      <CatalogPagination page={page.page} pages={lastPage(page)} size={page.size} onPage={page => filter({ page })} onSize={size => filter({ size })} />
    </>}
    {selection && <PublicProjectInspector project={details && "data" in details ? details.data : undefined}
      error={details && "error" in details ? integrationErrorMessage(details.error) : undefined}
      loading={!details} onClose={() => setSelection(undefined)} />}
  </section>;
}
