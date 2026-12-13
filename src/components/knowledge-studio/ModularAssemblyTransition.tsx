"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import type { Area } from "@/data/knowledge-studio-demo";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

gsap.registerPlugin(useGSAP, CustomEase);
export interface StudioAreaRequest { area: Area; immediate: boolean; sequence: number; completed: boolean }
type Phase = "idle" | "disassemble" | "commit" | "assemble";
type Pose = { x: number; y: number; scale: number };

/** Anima blocos semânticos reais. A coleção e os estados continuam no React. */
export function ModularAssemblyTransition({ value, request, onCommit, onSettled, children }: {
  value: Area; request: StudioAreaRequest; onCommit: (area: Area) => void; onSettled: () => void; children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ value, request, onCommit, onSettled });
  const controller = useRef<{ request: () => void; rendered: () => void } | null>(null);
  useLayoutEffect(() => { latest.current = { value, request, onCommit, onSettled }; });

  useGSAP((_, contextSafe) => {
    const region = root.current;
    const body = region?.querySelector<HTMLElement>("[data-assembly-content]");
    if (!region || !body || !contextSafe) return;
    let phase: Phase = "idle", timeline: gsap.core.Timeline | undefined;
    let cycle: gsap.Context | undefined, immediateCommit = false;
    const style = () => getComputedStyle(region);
    const seconds = (name: string) => {
      const raw = style().getPropertyValue(name).trim();
      return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1);
    };
    const exitDuration = () => seconds("--ds-studio-assembly-exit-duration");
    const enterDuration = () => seconds("--ds-studio-assembly-enter-duration");
    const ease = CustomEase.create("studio-assembly", style().getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    function units() {
      return Array.from(body!.querySelectorAll<HTMLElement>("[data-assembly-unit]")).filter(element =>
        element.offsetWidth && element.offsetHeight && !element.parentElement?.closest("[data-assembly-unit]")
      );
    }
    function poses(elements: HTMLElement[]) {
      const raw = style().getPropertyValue("--ds-studio-assembly-distance").trim();
      const distance = parseFloat(raw) * (raw.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);
      const scale = parseFloat(style().getPropertyValue("--ds-studio-assembly-scale"));
      return new Map(elements.map(element => [element, {
        x: (Math.random() < 0.5 ? -1 : 1) * distance * (0.25 + Math.random() * 0.75),
        y: (Math.random() < 0.5 ? -1 : 1) * distance * (0.4 + Math.random() * 0.6),
        scale: 1 - (1 - scale) * (0.5 + Math.random() * 0.5),
      }] as [HTMLElement, Pose]));
    }
    function setPhase(next: Phase) { phase = next; region!.dataset.assemblyState = next; }
    function clearCycle() { timeline?.kill(); timeline = undefined; cycle?.revert(); cycle = undefined; }
    function reset() {
      clearCycle();
      body!.inert = false; body!.style.removeProperty("visibility");
      region!.style.removeProperty("height"); region!.style.removeProperty("overflow");
      region!.removeAttribute("aria-busy"); immediateCommit = false; setPhase("idle");
    }
    function finish() { reset(); latest.current.onSettled(); }
    function snap() {
      const { value: current, request: next } = latest.current;
      reset();
      if (next.area !== current) {
        immediateCommit = true; body!.style.visibility = "hidden"; body!.inert = true;
        setPhase("commit"); latest.current.onCommit(next.area);
      } else if (next.sequence) latest.current.onSettled();
    }
    const rendered = contextSafe(() => {
      if (phase !== "commit") return;
      if (latest.current.request.area !== latest.current.value) { latest.current.onCommit(latest.current.request.area); return; }
      if (immediateCommit || getReducedMotion()) { finish(); return; }
      // Reverte os alvos antigos enquanto o corpo ainda está completamente oculto.
      clearCycle();
      const elements = units();
      if (!elements.length) { finish(); return; }
      const height = body.offsetHeight, initial = poses(elements), duration = enterDuration();
      const structure = elements.filter(element => element.dataset.assemblyUnit === "structure");
      const items = elements.filter(element => element.dataset.assemblyUnit === "item");
      const panels = elements.filter(element => element.dataset.assemblyUnit === "panel");
      cycle = gsap.context(() => {
        gsap.set(elements, {
          opacity: 0,
          x: (_index, element: HTMLElement) => initial.get(element)!.x,
          y: (_index, element: HTMLElement) => initial.get(element)!.y,
          scale: (_index, element: HTMLElement) => initial.get(element)!.scale,
          willChange: "transform, opacity",
        });
        timeline = gsap.timeline({ onComplete: finish });
        if (structure.length) timeline.to(structure, { opacity: 1, x: 0, y: 0, scale: 1, duration: duration * 0.46, stagger: { amount: duration * 0.12 }, ease }, 0);
        if (items.length) timeline.to(items, { opacity: 1, x: 0, y: 0, scale: 1, duration: duration * 0.58, stagger: { amount: duration * 0.22, from: "random" }, ease }, duration * 0.14);
        if (panels.length) timeline.to(panels, { opacity: 1, x: 0, y: 0, scale: 1, duration: duration * 0.6, stagger: { amount: duration * 0.12 }, ease }, duration * 0.28);
        // Uma conciliação de altura acompanha a montagem, sem esticar o conteúdo.
        timeline.to(region, { height, duration: timeline.duration(), ease }, 0);
      }, region);
      body.style.removeProperty("visibility"); setPhase("assemble");
    });
    const change = contextSafe(() => {
      const { request: next, value: current } = latest.current;
      if (!next.sequence) return;
      if (next.immediate || getReducedMotion() || document.hidden || !region.clientWidth || !CSS.supports("transform", "translate3d(0,0,0)")) { snap(); return; }
      if (phase === "disassemble" || phase === "commit") return;
      if (next.area === current) { if (phase === "idle") latest.current.onSettled(); return; }
      timeline?.kill();
      const elements = units();
      if (!elements.length) { snap(); return; }
      const height = region.getBoundingClientRect().height, destination = poses(elements), duration = exitDuration();
      region.style.height = `${height}px`; region.style.overflow = "clip";
      body.inert = true; region.setAttribute("aria-busy", "true");
      setPhase("disassemble"); cycle ??= gsap.context(() => {}, region);
      cycle.add(() => {
        timeline = gsap.timeline({ onComplete: () => {
          body.style.visibility = "hidden"; setPhase("commit");
          if (latest.current.request.area !== latest.current.value) latest.current.onCommit(latest.current.request.area);
          else rendered();
        } });
        timeline.to(elements, {
          opacity: 0,
          x: (_index, element: HTMLElement) => destination.get(element)!.x,
          y: (_index, element: HTMLElement) => destination.get(element)!.y,
          scale: (_index, element: HTMLElement) => destination.get(element)!.scale,
          willChange: "transform, opacity", duration: duration * 0.64,
          stagger: { amount: duration * 0.36, from: "random" }, ease,
        });
      });
    });
    controller.current = { request: change, rendered };
    const abort = new AbortController();
    const interrupt = () => { if (phase !== "idle") snap(); };
    window.addEventListener("resize", interrupt, { signal: abort.signal });
    window.addEventListener("scroll", interrupt, { signal: abort.signal, passive: true });
    document.addEventListener("visibilitychange", interrupt, { signal: abort.signal });
    document.addEventListener("keydown", event => { if (event.key === "Tab" || event.key === "Escape") interrupt(); }, { signal: abort.signal });
    let lastWidth = region.clientWidth;
    const resize = new ResizeObserver(() => { const width = region.clientWidth; if (width !== lastWidth) { lastWidth = width; interrupt(); } });
    resize.observe(region);
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) interrupt(); });
    return () => { abort.abort(); resize.disconnect(); unsubscribe(); reset(); controller.current = null; };
  }, { scope: root });
  useLayoutEffect(() => { controller.current?.request(); }, [request]);
  useLayoutEffect(() => { controller.current?.rendered(); }, [value]);
  return <div ref={root} className="ks-assembly" data-assembly-state="idle"><div data-assembly-content>{children}</div></div>;
}
