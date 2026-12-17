"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import { Tooltip } from "@/components/Tooltip";
import { catalogRevision, type Area } from "@/data/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";

gsap.registerPlugin(useGSAP, CustomEase);

export function StudioSidebar({ area, target, immediate, collapsed, liveProjects, onCollapse, onNavigate }: { area: Area; target: Area; immediate: boolean; collapsed: boolean; liveProjects: boolean; onCollapse: () => void; onNavigate: (area: Area) => void }) {
  const [open, setOpen] = useState(false), [instant, setInstant] = useState(false), id = useId(), trigger = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null), [resizing, setResizing] = useState(false);
  useLayoutEffect(() => {
    const workspace = sidebar.current?.closest(".ks-workspace");
    if (!workspace) return;
    const abort = new AbortController();
    let gridMoving = false;
    const update = () => setResizing(gridMoving || !!workspace.querySelector('[data-assembly-state]:not([data-assembly-state="idle"])'));
    const track = (event: Event) => {
      if (event.target === workspace && (event as TransitionEvent).propertyName === "grid-template-columns") { gridMoving = event.type === "transitionrun"; update(); }
    };
    for (const event of ["transitionrun", "transitionend", "transitioncancel"]) workspace.addEventListener(event, track, { signal: abort.signal });
    const observer = new MutationObserver(update); observer.observe(workspace, { subtree: true, attributes: true, attributeFilter: ["data-assembly-state"] });
    return () => { abort.abort(); observer.disconnect(); };
  }, []);
  const nav = useRef<HTMLElement>(null), destination = useRef(target), move = useRef<((animate: boolean) => void) | null>(null);
  useLayoutEffect(() => { destination.current = target; });
  useGSAP((_, contextSafe) => {
    const element = nav.current, pill = element?.querySelector<HTMLElement>("[data-studio-indicator]");
    if (!element || !pill || !contextSafe) return;
    let tween: gsap.core.Tween | undefined, positioned = false;
    const ease = CustomEase.create("studio-sidebar", getComputedStyle(element).getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const position = contextSafe((animate: boolean) => {
      const active = element.querySelector<HTMLElement>(`[data-studio-area="${destination.current}"]`);
      tween?.kill();
      if (!active || !element.offsetWidth) { positioned = false; delete element.dataset.indicatorReady; return; }
      const bounds = element.getBoundingClientRect(), box = active.getBoundingClientRect();
      const to = { x: box.left - bounds.left, y: box.top - bounds.top, width: box.width, height: box.height };
      const style = getComputedStyle(element);
      const ms = (name: string) => { const value = style.getPropertyValue(name).trim(); return parseFloat(value) / (value.endsWith("ms") ? 1000 : 1); };
      if (animate && positioned && !getReducedMotion()) tween = gsap.to(pill, { ...to, duration: ms("--ds-studio-assembly-exit-duration"), ease });
      else gsap.set(pill, to);
      positioned = true; element.dataset.indicatorReady = "true";
    });
    move.current = position; position(false);
    const resize = new ResizeObserver(() => position(false)); resize.observe(element);
    const abort = new AbortController();
    document.fonts.addEventListener("loadingdone", () => position(false), { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) position(false); });
    return () => { tween?.kill(); resize.disconnect(); abort.abort(); unsubscribe(); move.current = null; delete element.dataset.indicatorReady; };
  }, { scope: nav });
  useLayoutEffect(() => { move.current?.(!immediate); }, [target, immediate]);
  useLayoutEffect(() => { move.current?.(false); }, [collapsed, open]);
  const groups: { label: string; areas: Area[] }[] = [{ label: text.groups.catalog, areas: ["dashboard", "projects", "experiences", "education", "courses", "skills"] }, { label: text.groups.governance, areas: ["sources", "snapshots"] }];
  return <aside ref={sidebar} className="ks-sidebar" data-collapsed={collapsed} data-open={open} data-sidebar-instant={instant} onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus({ preventScroll: true }); } }}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="ks-mobile-nav ks-button"><StudioIcon name={area} /><span>{text.areas[area]}</span><StudioIcon name="chevron" /></button>
    <div className="ks-sidebar-content" id={id}>
      <div className="ks-sidebar-heading"><span className="ks-sidebar-wordmark">STUDIO<span className="text-primary"> / </span>KS</span><Tooltip content={collapsed ? text.expand : text.collapse} side="top" align="start" disabled={resizing}><button type="button" aria-label={collapsed ? text.expand : text.collapse} aria-expanded={!collapsed} aria-controls={id} onClick={event => { setInstant(event.detail === 0); onCollapse(); }} className="ks-collapse ks-icon-button ds-press"><StudioIcon name="panel" /></button></Tooltip></div>
      <nav ref={nav} aria-label={text.navigation}><span data-studio-indicator aria-hidden="true" />{groups.map(group => <div key={group.label} className="ks-nav-group"><p className="ks-nav-group-label">{group.label}</p><ul>{group.areas.map(value => <li key={value}><Tooltip content={text.areas[value]} side="right" disabled={!collapsed || resizing} media="(min-width: 64rem)"><button type="button" data-studio-area={value} data-selected={target === value} aria-label={text.areas[value]} aria-current={area === value ? "page" : undefined} aria-controls="ks-area" onClick={() => { setOpen(false); onNavigate(value); }} className="ks-nav-item"><StudioIcon name={value} /><span className="ks-nav-label">{text.areas[value]}</span></button></Tooltip></li>)}</ul></div>)}</nav>
      <p className="ks-sidebar-foot"><span className="ks-status-dot" aria-hidden="true" /><span className="ks-nav-label">{liveProjects ? text.publicProjects.readOnly : <>{text.readOnly}<span className="block font-mono text-muted-foreground">fixtures / {catalogRevision}</span></>}</span></p>
    </div>
  </aside>;
}
