"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getAmbientPaused, getServerAmbientPaused, setAmbientPaused, subscribeAmbient } from "@/lib/ambient-preference";
import { getReducedMotion, getServerReducedMotion, getSystemReducedMotion, setReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import type { ExpandingPanelController } from "./ExpandingPanelMotion";
import messages from "@/utils/pt-BR.json";
import { Tooltip } from "./Tooltip";

const PanelMotion = dynamic(() => import("./ExpandingPanelMotion").then((module) => module.ExpandingPanelMotion).catch(() => () => null), { ssr: false });
const paths = {
  closed: ["M4 6L20 6M9 3L9 9", "M4 12L20 12M15 9L15 15", "M4 18L20 18M9 15L9 21"],
  open: ["M6 6L18 18M6 6L6 6", "M12 12L12 12M12 12L12 12", "M6 18L18 6M6 18L6 18"],
};

export function AppearancePreferences() {
  const id = useId();
  const paused = useSyncExternalStore(subscribeAmbient, getAmbientPaused, getServerAmbientPaused);
  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const systemReduced = useSyncExternalStore(subscribeReducedMotion, getSystemReducedMotion, getServerReducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const controller = useRef<ExpandingPanelController | null>(null);
  const openRef = useRef(false);
  const keyboard = useRef(false);
  const [open, setOpen] = useState(false);
  const [motionRoot, setMotionRoot] = useState<HTMLDivElement | null>(null);
  const [requested, setRequested] = useState(false);
  const assignRoot = useCallback((element: HTMLDivElement | null) => { root.current = element; setMotionRoot(element); }, []);
  const changeOpen = useCallback((value: boolean, immediate = false) => {
    openRef.current = value;
    controller.current?.setOpen(value, immediate);
    setOpen(value);
  }, []);
  const measure = useCallback(() => {
    const element = panel.current;
    if (!element) return;
    const box = element.getBoundingClientRect();
    element.style.maxWidth = `max(var(--ds-target-min), calc(${box.right}px - var(--ds-space-lg)))`;
    const top = Math.max(0, box.top);
    const scroll = element.querySelector<HTMLElement>("[data-preferences-scroll]");
    if (scroll) scroll.style.maxHeight = `max(var(--ds-target-min), calc(100dvh - ${top}px - var(--ds-space-lg)))`;
  }, []);
  const fit = useCallback(() => { measure(); controller.current?.finish(); }, [measure]);

  useLayoutEffect(() => {
    measure();
    if (controller.current) controller.current.setOpen(open, keyboard.current || reduced);
    else {
      if (panel.current) panel.current.style.visibility = open ? "visible" : "hidden";
      root.current?.querySelectorAll<SVGPathElement>("[data-expanding-icon]").forEach((line, index) => line.setAttribute("d", paths[open ? "open" : "closed"][index]));
      if (root.current) root.current.dataset.preferencesState = open ? "open" : "closed";
    }
    if (!open) return;
    if (keyboard.current || (panel.current?.contains(document.activeElement) && document.activeElement instanceof HTMLButtonElement && document.activeElement.disabled)) {
      (panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? panel.current)?.focus({ preventScroll: true });
    }
    keyboard.current = false;
  }, [open, reduced, measure]);

  useEffect(() => {
    const abort = new AbortController();
    const close = () => {
      if (!openRef.current) return;
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      changeOpen(false, true);
    };
    document.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }, { signal: abort.signal });
    document.addEventListener("keydown", (event) => {
      if (openRef.current && event.key === "Escape") { event.preventDefault(); close(); trigger.current?.focus({ preventScroll: true }); }
    }, { signal: abort.signal });
    window.addEventListener("resize", fit, { signal: abort.signal });
    return () => abort.abort();
  }, [changeOpen, fit]);

  return (
    <div ref={assignRoot} data-appearance-preferences className="relative z-30 shrink-0" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) changeOpen(false, true);
    }}>
      <Tooltip content={messages.PLATFORM_MOTION_PREFERENCES} disabled={open} align="end"><button ref={trigger} type="button" aria-label={messages.PLATFORM_MOTION_PREFERENCES}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-panel`}
        onPointerEnter={() => setRequested(true)} onFocus={() => setRequested(true)} onPointerDown={() => setRequested(true)}
        onClick={(event) => { keyboard.current = event.detail === 0; changeOpen(!openRef.current, keyboard.current); }}
        className={`ds-press relative z-10 inline-flex size-(--ds-target-min) items-center justify-center rounded-panel border-control-border [border-width:var(--ds-border-width)] transition-colors duration-(--ds-duration-fast) ease-standard ${open ? "text-primary" : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" aria-hidden="true" focusable="false" className="size-ds-xl">
          {paths.closed.map((d, index) => <path key={index} data-expanding-icon d={d} />)}
        </svg>
      </button></Tooltip>
      <div ref={panel} id={`${id}-panel`} role="dialog" tabIndex={-1} aria-labelledby={`${id}-title`} aria-describedby={`${id}-subtitle`}
        data-expanding-panel inert={!open} aria-hidden={!open}
        className="invisible absolute end-0 top-full isolate mt-ds-sm w-[calc(var(--ds-space-4xl)*6)] max-w-[calc(100vw-var(--ds-space-lg)*2)] rounded-overlay text-foreground"
        onFocusCapture={() => controller.current?.finish()}>
        <div data-expanding-surface aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-overlay border-border bg-surface shadow-overlay [border-width:var(--ds-border-width)]" />
        <div data-preferences-scroll data-expanding-content className="overflow-y-auto overscroll-contain rounded-overlay p-ds-lg sm:p-ds-xl">
          <div data-expanding-item className="pb-ds-lg">
            <h2 id={`${id}-title`} className="text-heading-sm font-semibold leading-heading">{messages.PLATFORM_APPEARANCE_TITLE}</h2>
            <p id={`${id}-subtitle`} className="mt-ds-xs text-caption text-muted-foreground">{messages.PLATFORM_APPEARANCE_SUBTITLE}</p>
          </div>
          <div className="border-border [border-block-start-width:var(--ds-border-width)]">
            <button type="button" role="switch" aria-checked={!paused && !reduced} disabled={reduced}
              aria-labelledby={`${id}-ambient`} aria-describedby={`${id}-ambient-help`} onClick={() => setAmbientPaused(!paused)} data-expanding-item
              className="ds-preference-switch grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-ds-md rounded-card py-ds-lg text-start hover:bg-muted active:bg-background disabled:cursor-not-allowed disabled:text-muted-foreground">
              <span aria-hidden="true" className="inline-flex size-ds-2xl items-center justify-center rounded-card bg-muted">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-border-width)" strokeLinecap="round" className="size-ds-xl"><path d="M3 7c3-4 6 4 9 0s6 4 9 0M3 12c3-4 6 4 9 0s6 4 9 0M3 17c3-4 6 4 9 0s6 4 9 0" /></svg>
              </span>
              <span><span id={`${id}-ambient`} className="block text-body font-medium">{messages.PLATFORM_ANIMATED_BACKGROUND}</span><span id={`${id}-ambient-help`} className="mt-ds-xs block text-caption text-muted-foreground">{reduced ? messages.PLATFORM_BACKGROUND_REDUCED_HELP : messages.PLATFORM_BACKGROUND_HELP}</span></span>
              <span aria-hidden="true" className="ds-preference-track"><span className="ds-preference-thumb" /></span>
            </button>
            <div className="border-border [border-block-start-width:var(--ds-border-width)]">
              <button type="button" role="switch" aria-checked={reduced} disabled={systemReduced}
                aria-labelledby={`${id}-reduce`} aria-describedby={`${id}-reduce-help`} onClick={() => setReducedMotion(!reduced)} data-expanding-item
                className="ds-preference-switch grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-ds-md rounded-card py-ds-lg text-start hover:bg-muted active:bg-background disabled:cursor-not-allowed disabled:text-muted-foreground">
                <span aria-hidden="true" className="inline-flex size-ds-2xl items-center justify-center rounded-card bg-muted">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-border-width)" strokeLinecap="round" className="size-ds-xl"><circle cx="12" cy="12" r="8" /><path d="M9 9v6m6-6v6" /></svg>
                </span>
                <span><span id={`${id}-reduce`} className="block text-body font-medium">{messages.PLATFORM_REDUCE_MOTION}</span><span id={`${id}-reduce-help`} className="mt-ds-xs block text-caption text-muted-foreground">{systemReduced ? messages.PLATFORM_SYSTEM_MOTION_HELP : messages.PLATFORM_REDUCE_MOTION_HELP}</span></span>
                <span aria-hidden="true" className="ds-preference-track"><span className="ds-preference-thumb" /></span>
              </button>
            </div>
          </div>
        </div>
      </div>
      {requested && motionRoot && <PanelMotion root={motionRoot} controllerRef={controller} openRef={openRef} paths={paths} align="right" stateKey="preferencesState" durationToken="--ds-motion-message-duration" />}
    </div>
  );
}
