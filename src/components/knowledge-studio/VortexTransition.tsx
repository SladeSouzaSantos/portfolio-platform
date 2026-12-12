"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import type { Area } from "@/data/knowledge-studio-demo";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import { createVortexField } from "./vortex-field";

gsap.registerPlugin(useGSAP, CustomEase);
export interface StudioAreaRequest { area: Area; immediate: boolean; sequence: number; completed: boolean }
type Phase = "idle" | "absorb" | "commit" | "reveal";

/** Um só conteúdo React: troca oculta, sem clones de tabelas ou render por frame. */
export function VortexTransition({ value, request, onCommit, onSettled, children }: {
  value: Area; request: StudioAreaRequest; onCommit: (area: Area) => void; onSettled: () => void; children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const filterId = `studio-vortex-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const latest = useRef({ value, request, onCommit, onSettled });
  const controller = useRef<{ request: () => void; rendered: () => void } | null>(null);
  useLayoutEffect(() => { latest.current = { value, request, onCommit, onSettled }; });

  useGSAP((_, contextSafe) => {
    const region = root.current;
    const body = region?.querySelector<HTMLElement>("[data-vortex-content]");
    const filter = region?.querySelector<SVGFilterElement>("filter");
    const image = region?.querySelector<SVGFEImageElement>("feImage");
    const displacement = region?.querySelector<SVGFEDisplacementMapElement>("feDisplacementMap");
    if (!region || !body || !filter || !image || !displacement || !contextSafe) return;
    let phase: Phase = "idle", timeline: gsap.core.Timeline | undefined;
    let cycle: gsap.Context | undefined, immediateCommit = false;
    let geometry: { x: number; y: number; radius: number; displacement: number } | undefined;
    const pull = { value: 0 };
    const seconds = (name: string) => {
      const raw = getComputedStyle(region).getPropertyValue(name).trim();
      return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1);
    };
    // Parâmetros locais solicitados no briefing, sem reutilizar tokens de mensagens/stagger.
    const absorbDuration = () => seconds("--ds-studio-vortex-absorb-duration");
    const revealDuration = () => seconds("--ds-studio-vortex-reveal-duration");
    const curve = getComputedStyle(region).getPropertyValue("--ds-ease-standard").trim().replace(/^cubic-bezier\(|\)$/g, "");
    const revealEase = CustomEase.create("studio-vortex-reveal", curve);

    function setPhase(next: Phase) { phase = next; region!.dataset.vortexState = next; }
    function paint() {
      if (!geometry) return;
      const amount = pull.value;
      const radius = geometry.radius * (1 - amount);
      displacement!.setAttribute("scale", String(geometry.displacement * amount));
      body!.style.transform = `rotate(${amount * 32}deg) scale(${1 - amount}) skew(${amount * -5}deg, ${amount * 3}deg)`;
      body!.style.maskImage = `radial-gradient(circle at ${geometry.x}px ${geometry.y}px, var(--ds-foreground) ${radius}px, transparent ${radius + 1}px)`;
    }
    function prepareGeometry() {
      const bounds = region!.getBoundingClientRect(), height = body!.offsetHeight;
      const start = Math.max(0, -bounds.top), end = Math.min(height, innerHeight - bounds.top);
      if (!bounds.width || end <= start) return false;
      // Mantém o mesmo pivô durante a troca; a malha só é reconstruída oculta.
      const y = geometry?.y ?? (start + end) / 2;
      if (y > height || y < start || y > end) return false;
      const map = createVortexField(bounds.width, end - start, y - start);
      if (!map) return false;
      geometry = { x: bounds.width / 2, y, radius: Math.hypot(bounds.width / 2, Math.max(y - start, end - y)) + 2, displacement: map.displacement };
      for (const element of [filter!, image!]) {
        element.setAttribute("x", "0"); element.setAttribute("y", String(start));
        element.setAttribute("width", String(bounds.width)); element.setAttribute("height", String(end - start));
      }
      image!.setAttribute("href", map.href);
      body!.style.transformOrigin = `${geometry.x}px ${geometry.y}px`;
      body!.style.filter = `url(#${filterId})`;
      body!.style.willChange = "transform";
      return true;
    }
    function reset() {
      timeline?.kill(); timeline = undefined;
      cycle?.revert(); cycle = undefined;
      body!.inert = false;
      for (const name of ["transform", "transform-origin", "filter", "mask-image", "visibility", "will-change"]) body!.style.removeProperty(name);
      region!.style.removeProperty("height"); region!.style.removeProperty("overflow");
      region!.removeAttribute("aria-busy");
      displacement!.setAttribute("scale", "0"); image!.removeAttribute("href");
      geometry = undefined; pull.value = 0; immediateCommit = false; setPhase("idle");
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
      try { if (!prepareGeometry()) { finish(); return; } } catch { finish(); return; }
      const height = body.offsetHeight;
      pull.value = 1; paint(); body.style.removeProperty("visibility");
      setPhase("reveal");
      cycle?.add(() => {
        timeline = gsap.timeline({ onComplete: finish });
        timeline.to(pull, { value: 0, duration: revealDuration(), ease: revealEase, onUpdate: paint }, 0);
        // Uma única conciliação de altura; o conteúdo não é esticado verticalmente.
        timeline.to(region, { height, duration: revealDuration(), ease: revealEase }, 0);
      });
    });
    const change = contextSafe(() => {
      const { request: next, value: current } = latest.current;
      if (!next.sequence) return;
      if (next.immediate || getReducedMotion() || document.hidden || !CSS.supports("filter", `url(#${filterId})`) || !CSS.supports("mask-image", "radial-gradient(black, transparent)")) { snap(); return; }
      if (phase === "absorb" || phase === "commit") return; // O último destino vence sem reiniciar a absorção.
      if (next.area === current) { if (phase === "idle") latest.current.onSettled(); return; }
      timeline?.kill();
      const height = region.getBoundingClientRect().height;
      region.style.height = `${height}px`; region.style.overflow = "clip";
      if (phase === "idle") {
        try { if (!prepareGeometry()) { snap(); return; } } catch { snap(); return; }
      }
      body.inert = true; region.setAttribute("aria-busy", "true");
      setPhase("absorb"); cycle ??= gsap.context(() => {}, region);
      cycle.add(() => {
        timeline = gsap.timeline({ onComplete: () => {
          pull.value = 1; paint(); body.style.visibility = "hidden"; setPhase("commit");
          if (latest.current.request.area !== latest.current.value) latest.current.onCommit(latest.current.request.area);
          else rendered();
        } });
        timeline.to(pull, { value: 1, duration: absorbDuration() * (1 - pull.value), ease: "power2.in", onUpdate: paint });
      });
    });
    controller.current = { request: change, rendered };
    const abort = new AbortController();
    const interrupt = () => { if (phase !== "idle") snap(); };
    window.addEventListener("resize", interrupt, { signal: abort.signal });
    window.addEventListener("scroll", interrupt, { signal: abort.signal, passive: true });
    document.addEventListener("visibilitychange", interrupt, { signal: abort.signal });
    document.addEventListener("keydown", event => { if (event.key === "Tab" || event.key === "Escape") interrupt(); }, { signal: abort.signal });
    const resize = new ResizeObserver(() => { const width = region.clientWidth; if (width !== lastWidth) { lastWidth = width; interrupt(); } });
    let lastWidth = region.clientWidth;
    resize.observe(region);
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) interrupt(); });
    return () => { abort.abort(); resize.disconnect(); unsubscribe(); reset(); controller.current = null; };
  }, { scope: root });
  useLayoutEffect(() => { controller.current?.request(); }, [request]);
  useLayoutEffect(() => { controller.current?.rendered(); }, [value]);
  return <div ref={root} className="ks-vortex" data-vortex-state="idle">
    <div data-vortex-content>{children}</div>
    <svg className="ks-vortex-defs" aria-hidden="true" focusable="false"><defs><filter id={filterId} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"><feImage result="field" preserveAspectRatio="none" /><feDisplacementMap in="SourceGraphic" in2="field" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter></defs></svg>
  </div>;
}
