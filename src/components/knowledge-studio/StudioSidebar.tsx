"use client";

import { useId, useRef, useState } from "react";
import { Tooltip } from "@/components/Tooltip";
import { catalogRevision, type Area } from "@/data/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";

export function StudioSidebar({ area, collapsed, onCollapse, onNavigate }: { area: Area; collapsed: boolean; onCollapse: () => void; onNavigate: (area: Area) => void }) {
  const [open, setOpen] = useState(false), id = useId(), trigger = useRef<HTMLButtonElement>(null);
  const groups: { label: string; areas: Area[] }[] = [{ label: text.groups.catalog, areas: ["dashboard", "projects", "experiences", "education", "courses", "skills"] }, { label: text.groups.governance, areas: ["sources", "snapshots"] }];
  return <aside className="ks-sidebar" data-collapsed={collapsed} data-open={open} onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus({ preventScroll: true }); } }}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="ks-mobile-nav ks-button"><StudioIcon name={area} /><span>{text.areas[area]}</span><StudioIcon name="chevron" /></button>
    <div className="ks-sidebar-content" id={id}>
      <div className="ks-sidebar-heading"><span className="ks-sidebar-wordmark">STUDIO<span className="text-primary"> / </span>KS</span><Tooltip content={collapsed ? text.expand : text.collapse}><button type="button" aria-label={collapsed ? text.expand : text.collapse} onClick={onCollapse} className="ks-collapse ks-icon-button ds-press"><StudioIcon name="panel" /></button></Tooltip></div>
      <nav aria-label={text.navigation}>{groups.map(group => <div key={group.label} className="ks-nav-group"><p className="ks-nav-group-label">{group.label}</p><ul>{group.areas.map(value => <li key={value}><Tooltip content={text.areas[value]}><button type="button" aria-label={text.areas[value]} aria-current={area === value ? "page" : undefined} aria-controls="ks-area" onClick={() => { setOpen(false); onNavigate(value); }} className="ks-nav-item"><StudioIcon name={value} /><span className="ks-nav-label">{text.areas[value]}</span></button></Tooltip></li>)}</ul></div>)}</nav>
      <p className="ks-sidebar-foot"><span className="ks-status-dot" aria-hidden="true" /><span className="ks-nav-label">{text.readOnly}<span className="block font-mono text-muted-foreground">fixtures / {catalogRevision}</span></span></p>
    </div>
  </aside>;
}
