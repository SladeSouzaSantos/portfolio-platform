"use client";

import { useCallback, useEffect, useState } from "react";
import { publicProjectsMaxPage } from "@/contracts/bff/public-projects";

type Result<T> = { data: T } | { error: unknown };
type Paging = { page: number; size: number };
type Page = Paging & { total: number };
type Selection = { id: string };

export function publicCatalogLastPage({ size, total }: Page) {
  return Math.max(1, Math.min(publicProjectsMaxPage, Math.ceil(total / size)));
}

export async function readPublicCatalog<T>(path: string, parameters: Record<string, string>, signal: AbortSignal): Promise<Result<T>> {
  const search = new URLSearchParams(parameters).toString();
  try {
    const response = await fetch(search ? `${path}?${search}` : path, {
      signal, cache: "no-store", redirect: "error", credentials: "omit",
    });
    if (response.ok) return { data: await response.json() as T };
    return { error: (await response.json().catch(() => null))?.code };
  } catch {
    return { error: "UPSTREAM_UNAVAILABLE" };
  }
}

export function usePublicCatalog<Query extends Paging, List extends Page, Detail>(
  path: string, initialQuery: Query, initialId?: string,
) {
  const [query, setQuery] = useState<Query>(initialQuery);
  const [list, setList] = useState<{ key: Query; response: Result<List> }>();
  const [selection, setSelection] = useState<Selection | undefined>(() => initialId ? { id: initialId } : undefined);
  const [detail, setDetail] = useState<{ key: Selection; response: Result<Detail> }>();

  useEffect(() => {
    const controller = new AbortController();
    const parameters = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, String(value)]));
    void readPublicCatalog<List>(path, parameters, controller.signal).then(response => {
      if (controller.signal.aborted) return;
      if ("data" in response && response.data.page > publicCatalogLastPage(response.data)) {
        setQuery(current => current === query ? { ...current, page: publicCatalogLastPage(response.data) } : current);
      } else setList({ key: query, response });
    });
    return () => controller.abort();
  }, [path, query]);

  useEffect(() => {
    if (!selection) return;
    const controller = new AbortController();
    void readPublicCatalog<Detail>(path, { id: selection.id }, controller.signal).then(response => {
      if (!controller.signal.aborted) setDetail({ key: selection, response });
    });
    return () => controller.abort();
  }, [path, selection]);

  const refresh = useCallback(() => {
    setQuery(current => ({ ...current }));
    setSelection(current => current ? { ...current } : current);
  }, []);

  useEffect(() => {
    function restore(event: PageTransitionEvent) { if (event.persisted) refresh(); }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [refresh]);

  return {
    query, setQuery, selection, setSelection, refresh,
    result: list?.key === query ? list.response : undefined,
    previous: list?.response,
    details: detail?.key === selection ? detail?.response : undefined,
  };
}
