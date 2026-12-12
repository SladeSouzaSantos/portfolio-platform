"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

gsap.registerPlugin(useGSAP, CustomEase);
export interface AreaRequest<T extends string> { area: T; immediate: boolean; sequence: number }

/** Só a apresentação espera pela cobertura; os dados permanecem no controlador React. */
export function PixelGridTransition<T extends string>({ value, request, onCommit, children }: {
  value: T; request: AreaRequest<T>; onCommit: (value: T) => void; children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ value, request, onCommit });
  const controller = useRef<{ request: () => void; rendered: () => void } | null>(null);
  useLayoutEffect(() => { latest.current = { value, request, onCommit }; });
  useGSAP((_, contextSafe) => {
    const region = root.current, body = region?.querySelector<HTMLElement>("[data-pixel-content]"), overlay = region?.querySelector<HTMLElement>("[data-pixel-overlay]");
    if (!region || !body || !overlay || !contextSafe) return;
    let timeline: gsap.core.Timeline | undefined;
    let phase: "idle" | "cover" | "commit" | "reveal" = "idle";
    let committed: T | undefined;
    const tiles = [...overlay.children] as HTMLElement[];
    const seconds = (name: string) => { const raw = getComputedStyle(region).getPropertyValue(name).trim(); return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1); };
    const ease = CustomEase.create("mcp-pixels", getComputedStyle(region).getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    function geometry(height: number) {
      const width = region!.clientWidth;
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize);
      let cell = Math.ceil(Math.max(width / 14, parseFloat(getComputedStyle(region!).getPropertyValue("--ds-space-4xl")) * unit, Math.sqrt(width * height / 180)));
      while (Math.ceil(width / cell) * Math.ceil(height / cell) > tiles.length) cell++;
      const columns = Math.max(1, Math.ceil(width / cell)), rows = Math.max(1, Math.ceil(height / cell));
      overlay!.style.gridTemplateColumns = `repeat(${columns}, ${cell}px)`;
      overlay!.style.gridAutoRows = `${cell}px`;
      tiles.forEach((tile, index) => { tile.hidden = index >= columns * rows; });
      return tiles.filter(tile => !tile.hidden);
    }
    const settle = () => {
      timeline?.kill(); timeline = undefined; phase = "idle"; committed = undefined;
      body.inert = false; body.style.removeProperty("visibility");
      region.style.removeProperty("height"); region.style.removeProperty("overflow");
      overlay.style.visibility = "hidden";
      tiles.forEach(tile => { tile.style.removeProperty("opacity"); tile.style.removeProperty("transform"); tile.style.removeProperty("will-change"); });
      region.dataset.pixelState = "idle";
    };
    const snap = () => {
      settle();
      const { request: next, value: current, onCommit: commit } = latest.current;
      if (next.area !== current) commit(next.area);
    };
    const reveal = contextSafe(() => {
      if (phase !== "commit" || latest.current.value !== committed) return;
      if (latest.current.request.area !== latest.current.value) {
        committed = latest.current.request.area;
        latest.current.onCommit(committed);
        return;
      }
      const nextHeight = body.getBoundingClientRect().height;
      const cells = geometry(Math.max(nextHeight, region.getBoundingClientRect().height));
      gsap.set(cells, { opacity: 1, scale: 1 });
      body.style.removeProperty("visibility");
      phase = "reveal"; region.dataset.pixelState = phase;
      const half = seconds("--ds-route-duration") / 2, duration = Math.min(seconds("--ds-duration-normal"), half);
      timeline = gsap.timeline({ onComplete: settle });
      // Única interpolação de layout: reconcilia alturas sob a malha, sem salto do rodapé.
      timeline.to(region, { height: nextHeight, duration: half, ease }, 0);
      timeline.to(cells, { opacity: 0, scale: Number(getComputedStyle(region).getPropertyValue("--ds-motion-message-scale")), duration, stagger: { amount: Math.max(0, half - duration), from: "random" }, ease }, 0);
    });
    const change = contextSafe(() => {
      const { request: next, value: current } = latest.current;
      if (next.immediate || getReducedMotion() || document.hidden || !region.clientWidth) { snap(); return; }
      if (phase === "cover" || phase === "commit") return; // A cobertura sempre confirma a última intenção.
      if (next.area === current) { if (phase !== "idle") settle(); return; }
      timeline?.kill();
      const height = region.getBoundingClientRect().height;
      region.style.height = `${height}px`; region.style.overflow = "clip";
      body.inert = true;
      overlay.style.visibility = "visible";
      const cells = geometry(height);
      phase = "cover"; region.dataset.pixelState = phase;
      const half = seconds("--ds-route-duration") / 2, duration = Math.min(seconds("--ds-duration-normal"), half);
      timeline = gsap.timeline({ onComplete: () => {
        const target = latest.current.request.area;
        if (target === latest.current.value) { settle(); return; }
        phase = "commit"; region.dataset.pixelState = phase; committed = target;
        body.style.visibility = "hidden";
        latest.current.onCommit(target);
      } });
      timeline.to(cells, { opacity: 1, scale: 1, duration, stagger: { amount: Math.max(0, half - duration), from: "random" }, ease }, 0);
    });
    controller.current = { request: change, rendered: reveal };
    const abort = new AbortController();
    window.addEventListener("resize", snap, { signal: abort.signal });
    document.addEventListener("visibilitychange", snap, { signal: abort.signal });
    region.addEventListener("keydown", snap, { signal: abort.signal });
    // Tab deve alcançar imediatamente controles visíveis, nunca atravessar uma revelação.
    document.addEventListener("keydown", event => { if (event.key === "Tab" && phase !== "idle") snap(); }, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) snap(); });
    return () => { abort.abort(); unsubscribe(); settle(); controller.current = null; };
  }, { scope: root });
  useLayoutEffect(() => { controller.current?.request(); }, [request]);
  useLayoutEffect(() => { controller.current?.rendered(); }, [value]);
  return <div ref={root} data-pixel-state="idle" className="mcp-area-transition">
    <div data-pixel-content>{children}</div>
    <div data-pixel-overlay aria-hidden="true" className="mcp-pixel-grid">{Array.from({ length: 240 }, (_, index) => <span key={index} />)}</div>
  </div>;
}
