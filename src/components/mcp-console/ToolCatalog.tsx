"use client";

import { useId, useState } from "react";
import { catalogLabels, type CatalogState } from "@/data/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";
import { Tooltip } from "@/components/Tooltip";

interface ToolCatalogProps<Name extends string> {
  tools: readonly { name: Name; description: string; domain: string }[];
  selected: Name | undefined;
  state: CatalogState;
  busy: boolean;
  onSelect: (name: Name) => void;
  onRestore: () => void;
  alwaysExpanded?: boolean;
  discovery?: boolean;
}

export function ToolCatalog<Name extends string>({ tools, selected, state, busy, onSelect, onRestore, alwaysExpanded = false, discovery = false }: ToolCatalogProps<Name>) {
  const [query, setQuery] = useState(""), [domain, setDomain] = useState(""), [expanded, setExpanded] = useState(false);
  const [order, setOrder] = useState("ascending");
  const id = useId();
  const filtered = tools.filter(tool => (!domain || tool.domain === domain) && `${tool.name} ${tool.description}`.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR")));
  if (discovery) filtered.sort((left, right) => left.name.localeCompare(right.name) * (order === "descending" ? -1 : 1));
  const available = state === "ready" || state === "stale";
  return <aside aria-labelledby={`${id}-title`} className="min-w-0 rounded-panel border-border bg-surface [border-width:var(--ds-border-width)] xl:self-start">
    <div className="flex items-center justify-between gap-ds-sm border-border p-ds-lg [border-block-end-width:var(--ds-border-width)]"><h2 id={`${id}-title`} className="flex shrink-0 items-center gap-ds-sm text-body font-semibold"><ConsoleIcon name="tools" />{text.tools}<span className="shrink-0 rounded-control bg-muted px-ds-sm font-mono text-caption font-normal text-muted-foreground">{available ? tools.length : 0}</span></h2>{!discovery && <span className="hidden font-mono text-caption text-muted-foreground xl:inline">LOCAL</span>}
    {!alwaysExpanded && <Tooltip content={text.changeTool} className="xl:hidden" media="(max-width: 39.99rem)" disabled={expanded}><button type="button" aria-label={text.changeTool} aria-expanded={expanded} aria-controls={`${id}-content`} onClick={() => setExpanded(!expanded)} className="inline-flex min-h-(--ds-target-min) min-w-(--ds-target-min) items-center justify-center gap-ds-sm rounded-control px-ds-sm text-caption text-primary hover:bg-muted xl:hidden"><span className="hidden sm:inline">{text.changeTool}</span><ConsoleIcon name="chevron" /></button></Tooltip>}</div>
    <div id={`${id}-content`} className={`${alwaysExpanded || expanded ? "block" : "hidden"} xl:block`}>
      <div className="space-y-ds-md p-ds-md"><label className="block"><span className="sr-only">{text.search}</span><span className="relative block"><span className="pointer-events-none absolute start-ds-md top-ds-md text-muted-foreground"><ConsoleIcon name="search" /></span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={text.searchPlaceholder} className="min-h-(--ds-target-min) w-full min-w-0 rounded-control border-control-border bg-background py-ds-sm pe-ds-md ps-ds-2xl text-caption [border-width:var(--ds-border-width)]" /></span></label>
      <label className="block"><span className="sr-only">{discovery ? text.parameters : text.domain}</span><select value={domain} onChange={event => setDomain(event.target.value)} className="min-h-(--ds-target-min) w-full rounded-control border-control-border bg-surface px-ds-sm text-caption [border-width:var(--ds-border-width)]"><option value="">{discovery ? text.discovery.allParameters : text.allDomains}</option>{[...new Set(tools.map(tool => tool.domain))].map(value => <option key={value}>{value}</option>)}</select></label>
      {discovery && <label className="block"><span className="sr-only">{text.discovery.order}</span><select value={order} onChange={event => setOrder(event.target.value)} className="min-h-(--ds-target-min) w-full rounded-control border-control-border bg-surface px-ds-sm text-caption [border-width:var(--ds-border-width)]"><option value="ascending">{text.discovery.ascending}</option><option value="descending">{text.discovery.descending}</option></select></label>}</div>
      {!available ? <div className="space-y-ds-md p-ds-lg"><p className="font-medium">{catalogLabels[state]}</p>{state === "loading" && <div aria-hidden="true" className="space-y-ds-sm">{[0, 1, 2].map(index => <div key={index} className="h-(--ds-target-min) rounded-control bg-background" />)}</div>}<p className="text-caption text-muted-foreground">{text.catalogMessages[state]}</p><button type="button" onClick={onRestore} className="min-h-(--ds-target-min) rounded-control text-start text-caption font-medium text-primary underline">{text.restoreCatalog}</button></div> : !filtered.length ? <div className="space-y-ds-md p-ds-lg"><h3 className="text-body font-medium">{text.noFilterTitle}</h3><p className="text-caption text-muted-foreground">{text.noFilterMessage}</p><button type="button" onClick={() => { setQuery(""); setDomain(""); }} className="min-h-(--ds-target-min) rounded-control text-primary underline">{text.clearFilters}</button></div> : <ul aria-label={text.tools} className="max-h-[calc(var(--ds-space-4xl)*7)] overflow-y-auto overscroll-contain p-ds-sm xl:max-h-[calc(var(--ds-space-4xl)*10)]">{filtered.map(tool => <li key={tool.name}><button type="button" disabled={busy} aria-pressed={selected === tool.name} onClick={() => { onSelect(tool.name); setExpanded(false); }} className={`mb-ds-xs w-full rounded-card border-transparent p-ds-md text-start [border-width:var(--ds-border-width)] disabled:cursor-wait ${selected === tool.name ? "border-primary bg-muted text-primary" : "text-foreground hover:bg-muted"}`}><span className="flex items-start gap-ds-sm"><span aria-hidden="true" className="mt-ds-xs font-mono text-caption text-primary">ƒ</span><span className="min-w-0"><span className="block overflow-x-auto whitespace-nowrap font-mono text-caption font-medium">{tool.name}</span><span className="mt-ds-xs block text-caption text-muted-foreground">{tool.domain}</span></span></span></button></li>)}</ul>}
      <p className="border-border p-ds-md font-mono text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]">{discovery ? text.tools : text.examples} · {available ? `${filtered.length}/${tools.length}` : "0"}</p>
    </div>
  </aside>;
}
