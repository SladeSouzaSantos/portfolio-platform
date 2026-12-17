"use client";

import { useEffect, useState } from "react";
import { publicProjectsMaxPage, publicProjectsPath, type PublicProjectsPage } from "@/contracts/bff/public-projects";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";
import { StudioSkeleton } from "./StudioParts";

type Query = { page: number; size: number };
type Result = { query: Query } & ({ data: PublicProjectsPage } | { error: unknown });

function lastPage({ size, total }: PublicProjectsPage) {
  return Math.max(1, Math.min(publicProjectsMaxPage, Math.ceil(total / size)));
}

export function PublicProjectsList() {
  const [query, setQuery] = useState<Query>({ page: 1, size: 5 });
  const [result, setResult] = useState<Result>();
  const visible = result?.query === query ? result : undefined;
  const data = visible && "data" in visible ? visible.data : undefined;
  const failed = visible && "error" in visible;
  const loading = !visible;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const params = new URLSearchParams({ page: String(query.page), size: String(query.size) });
        const response = await fetch(`${publicProjectsPath}?${params}`, {
          cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal,
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => null);
          if (!controller.signal.aborted) setResult({ query, error: failure?.code });
          return;
        }
        const page: PublicProjectsPage = await response.json();
        if (controller.signal.aborted) return;
        if (page.page > lastPage(page)) {
          setQuery(current => current === query ? { ...query, page: lastPage(page) } : current);
          return;
        }
        setResult({ query, data: page });
      } catch {
        if (!controller.signal.aborted) setResult({ query, error: "UPSTREAM_UNAVAILABLE" });
      }
    }
    void load();
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setQuery(current => ({ ...current })); };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  return <section className="ks-list" aria-label={text.publicProjects.list}>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{loading ? (result ? text.publicProjects.updating : text.messages.KS_RECORDS_LOADING.title) :
        data ? `${data.total} ${data.total === 1 ? text.publicProjects.projectOne : text.publicProjects.projectMany}` : null}</p>
      <button type="button" className="ks-text-button" onClick={() => setQuery(current => ({ ...current }))}>{text.publicProjects.refresh}</button>
    </div>
    <div aria-busy={loading}>
      {loading && <StudioSkeleton />}
      {failed && <div className="ks-notice text-error" data-assembly-unit="panel" role="alert"><StudioIcon name="info" /><p>{integrationErrorMessage(visible.error)}</p></div>}
      {data?.total === 0 && <div className="ks-empty" data-assembly-unit="panel"><p>{text.publicProjects.empty}</p></div>}
      {!!data?.items.length && <div className="ks-table-scroll" data-assembly-unit="panel"><table className="ks-table ks-public-projects-table">
        <caption className="sr-only">{text.publicProjects.list}</caption>
        <thead><tr><th scope="col">{text.record}</th></tr></thead>
        <tbody>{data.items.map(({ id, name }) => <tr key={id}><td><span className="ks-record-title break-words">{name}</span><span className="ks-record-id break-all">{id}</span></td></tr>)}</tbody>
      </table></div>}
    </div>
    <footer className="ks-pagination" data-assembly-unit="panel">
      <label className="flex items-center gap-ds-sm"><span>{text.pageSize}</span><select value={query.size} onChange={event => setQuery({ page: 1, size: Number(event.target.value) })} className="ks-control">{[5, 10, 20].map(size => <option key={size}>{size}</option>)}</select></label>
      <div className="flex items-center gap-ds-sm">
        <button type="button" aria-label={text.previous} disabled={loading || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })} className="ks-icon-button"><span className="rotate-180"><StudioIcon name="arrow" /></span></button>
        <span className="whitespace-nowrap font-mono">{text.page} {query.page}{data && ` ${text.of} ${lastPage(data)}`}</span>
        <button type="button" aria-label={text.next} disabled={!data?.hasNext} onClick={() => setQuery({ ...query, page: query.page + 1 })} className="ks-icon-button"><StudioIcon name="arrow" /></button>
      </div>
    </footer>
  </section>;
}
