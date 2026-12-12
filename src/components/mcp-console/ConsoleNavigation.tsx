"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { ExpandingPanelMotion, type ExpandingPanelController } from "@/components/ExpandingPanelMotion";
import { MenuIcon } from "@/components/MenuIcon";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";

gsap.registerPlugin(useGSAP, CustomEase);
export type ConsoleArea = keyof typeof text.nav;
const icons = { overview: "overview", explorer: "tools", playground: "terminal", history: "history", settings: "settings" } as const;
const areas = Object.keys(text.nav) as ConsoleArea[];

export function ConsoleNavigation({ selected, count, immediate: instant = false, onSelect }: { selected: ConsoleArea; count: number; immediate?: boolean; onSelect: (area: ConsoleArea, immediate?: boolean) => void }) {
  const desktop = useRef<HTMLDivElement>(null), mobile = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const [motionRoot, setMotionRoot] = useState<HTMLDivElement | null>(null), [open, setOpen] = useState(false);
  const openRef = useRef(false), controller = useRef<ExpandingPanelController | null>(null);
  const immediate = useRef(false);
  const assignMobile = useCallback((element: HTMLDivElement | null) => { mobile.current = element; setMotionRoot(element); }, []);
  const fitPanel = useCallback(() => {
    const root = mobile.current, panel = root?.querySelector<HTMLElement>("[data-expanding-panel]"), content = panel?.querySelector<HTMLElement>("[data-expanding-content]");
    if (!root || !panel || !content) return;
    const box = root.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(root).getPropertyValue("--ds-space-sm")) * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const below = innerHeight - box.bottom - gap, above = box.top - gap;
    const flipped = below < content.scrollHeight && above > below;
    root.dataset.anchor = flipped ? "above" : "below";
    content.style.maxHeight = `max(var(--ds-target-min), ${Math.max(0, flipped ? above : below)}px)`;
  }, []);
  const panelId = useId();
  const move = useRef<((animate: boolean) => void) | null>(null);
  function close(restore = false) { openRef.current = false; setOpen(false); if (restore) trigger.current?.focus({ preventScroll: true }); }
  useGSAP((_, safe) => {
    const root = desktop.current, pill = root?.querySelector<HTMLElement>("[data-console-indicator]");
    if (!root || !pill || !safe) return;
    let tween: gsap.core.Tween | undefined, positioned = false, geometry = "";
    const position = safe((animate: boolean, force = false) => {
      const active = root.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active || !root.offsetWidth) return;
      const box = root.getBoundingClientRect(), target = active.getBoundingClientRect();
      const to = { x: target.left - box.left - root.clientLeft, y: target.top - box.top - root.clientTop, width: target.width, height: target.height };
      const next = JSON.stringify(to);
      // ResizeObserver também pode notificar sem mudança de geometria. Não conclua o tween em andamento.
      if (positioned && geometry === next && !force) return;
      geometry = next;
      tween?.kill();
      if (animate && positioned && !getReducedMotion()) {
        const style = getComputedStyle(root), ease = CustomEase.create("mcp-area-indicator", style.getPropertyValue("--ds-route-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
        const duration = style.getPropertyValue("--ds-nav-duration").trim();
        tween = gsap.to(pill, { ...to, duration: parseFloat(duration) / (duration.endsWith("ms") ? 1000 : 1), ease });
      } else gsap.set(pill, to);
      positioned = true; pill.style.visibility = "visible";
    });
    move.current = position; position(false);
    const observer = new ResizeObserver(() => position(false)); observer.observe(root);
    const abort = new AbortController();
    document.fonts.addEventListener("loadingdone", () => position(false), { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => position(false, true));
    return () => { observer.disconnect(); abort.abort(); unsubscribe(); tween?.kill(); move.current = null; };
  }, { scope: desktop });
  useLayoutEffect(() => { move.current?.(!instant); }, [selected, count, instant]);
  useLayoutEffect(() => {
    openRef.current = open;
    if (open) fitPanel();
    if (controller.current) controller.current.setOpen(open, immediate.current);
    else if (mobile.current) {
      const panel = mobile.current.querySelector<HTMLElement>("[data-expanding-panel]");
      if (panel) panel.style.visibility = open ? "visible" : "hidden";
    }
  }, [open, motionRoot, fitPanel]);
  useEffect(() => {
    const abort = new AbortController();
    document.addEventListener("pointerdown", event => { if (event.target instanceof Node && !mobile.current?.contains(event.target)) { if (mobile.current?.querySelector("[data-expanding-panel]")?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true }); close(); } }, { signal: abort.signal });
    document.addEventListener("keydown", event => { if (event.key === "Escape" && openRef.current) { event.preventDefault(); close(true); } }, { signal: abort.signal });
    window.addEventListener("resize", () => { if (mobile.current && getComputedStyle(mobile.current).display === "none") { if (mobile.current.contains(document.activeElement)) desktop.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus({ preventScroll: true }); close(); } else if (openRef.current) { fitPanel(); controller.current?.setOpen(true, true); } }, { signal: abort.signal });
    return () => abort.abort();
  }, [fitPanel]);
  const item = (area: ConsoleArea, compact = false) => <><ConsoleIcon name={icons[area]} /><span className="min-w-0">{text.nav[area]}</span>{area === "history" && count > 0 && <span className="mcp-count">{count}</span>}{compact && selected === area && <ConsoleIcon name="check" className="ms-auto size-ds-lg" />}</>;
  return <nav aria-label={text.navigation} className="mcp-area-nav">
    <div ref={desktop} className="mcp-desktop-areas"><span data-console-indicator aria-hidden="true" />{areas.map(area => <button key={area} type="button" data-area={area} aria-current={selected === area ? "page" : undefined} aria-controls="mcp-console-view" onClick={event => onSelect(area, event.detail === 0)}>{item(area)}</button>)}</div>
    <div ref={assignMobile} className="mcp-mobile-areas" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={panelId} aria-label={`${text.area}: ${text.nav[selected]}`} onClick={event => { immediate.current = event.detail === 0; openRef.current = !openRef.current; setOpen(openRef.current); }} className="mcp-area-trigger ds-press"><span className="inline-flex min-w-0 items-center gap-ds-sm"><ConsoleIcon name={icons[selected]} /><span>{text.nav[selected]}</span></span><MenuIcon /></button>
      <div id={panelId} data-expanding-panel inert={!open} aria-hidden={!open} className="mcp-area-popover" onFocusCapture={() => controller.current?.finish()}>
        <div data-expanding-surface aria-hidden="true" className="mcp-area-popover-surface" />
        <div data-expanding-content className="p-ds-sm"><p className="px-ds-md py-ds-sm text-caption text-muted-foreground">{text.area}</p>{areas.map(area => <button key={area} data-expanding-item type="button" aria-current={selected === area ? "page" : undefined} aria-controls="mcp-console-view" onClick={event => { close(true); onSelect(area, event.detail === 0); }} className="mcp-area-option">{item(area, true)}</button>)}</div>
      </div>
      {motionRoot && <ExpandingPanelMotion root={motionRoot} controllerRef={controller} openRef={openRef} />}
    </div>
  </nav>;
}
