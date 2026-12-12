"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

gsap.registerPlugin(useGSAP, CustomEase);
export interface AreaRequest<T extends string> { area: T; immediate: boolean; sequence: number }
const MAX_CELLS = 2048;

/** A malha é decorativa; seleção e dados continuam sob controle do React. */
export function PixelGridTransition<T extends string>({ value, request, onCommit, children }: {
  value: T; request: AreaRequest<T>; onCommit: (value: T) => void; children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ value, request, onCommit });
  const controller = useRef<{ request: () => void; rendered: () => void } | null>(null);
  useLayoutEffect(() => { latest.current = { value, request, onCommit }; });
  useGSAP((_, contextSafe) => {
    const region = root.current;
    const body = region?.querySelector<HTMLElement>("[data-pixel-content]");
    const overlay = region?.querySelector<HTMLElement>("[data-pixel-overlay]");
    const grid = region?.querySelector<HTMLElement>("[data-pixel-cells]");
    const before = region?.querySelector<HTMLElement>("[data-pixel-before]");
    const after = region?.querySelector<HTMLElement>("[data-pixel-after]");
    const veil = region?.querySelector<HTMLElement>("[data-pixel-veil]");
    if (!region || !body || !overlay || !grid || !before || !after || !veil || !contextSafe) return;
    let timeline: gsap.core.Timeline | undefined;
    let cycle: gsap.Context | undefined;
    let phase: "idle" | "cover" | "commit" | "layout" | "reveal" = "idle";
    let committed: T | undefined;
    let tiles: HTMLElement[] = [];
    let pixels: { element: HTMLElement; progress: number }[] = [];
    const toneBags = new Map<number, number[]>();
    const toneAt = (coordinate: number) => {
      const bagId = Math.floor(coordinate / 24);
      let bag = toneBags.get(bagId);
      if (!bag) {
        // Oito células de cada tom por bolsa, embaralhadas sem relação com linhas/colunas.
        bag = Array.from({ length: 24 }, (_, index) => index % 3);
        for (let index = bag.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [bag[index], bag[other]] = [bag[other], bag[index]];
        }
        toneBags.set(bagId, bag);
      }
      return bag[coordinate % 24];
    };
    const seconds = (name: string) => {
      const raw = getComputedStyle(region).getPropertyValue(name).trim();
      return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1);
    };
    const number = (name: string) => parseFloat(getComputedStyle(region).getPropertyValue(name));
    const length = (name: string) => {
      const raw = getComputedStyle(region).getPropertyValue(name).trim();
      return parseFloat(raw) * (raw.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);
    };
    const ease = CustomEase.create("mcp-pixels", getComputedStyle(region).getPropertyValue("--ds-pixel-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const revealEase = CustomEase.create("mcp-pixels-reveal", getComputedStyle(region).getPropertyValue("--ds-pixel-reveal-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const hiddenScale = number("--ds-pixel-scale-hidden"), coveredScale = number("--ds-pixel-scale-covered");
    const paint = () => {
      // Um escalar dirige opacidade/escala, sem leituras de layout por célula ou camadas 3D.
      for (const pixel of pixels) {
        const progress = Math.round(pixel.progress * 10000) / 10000;
        pixel.element.style.opacity = String(progress);
        pixel.element.style.transform = "scale(" + (hiddenScale + (coveredScale - hiddenScale) * progress) + ")";
      }
    };
    const coverTiming = () => {
      // A base legada de 600ms mantém cobertura em 240ms e layout em 120ms.
      const base = seconds("--ds-pixel-duration"), layout = base * number("--ds-pixel-layout-ratio");
      const half = (base - layout) / 2, tile = Math.min(seconds("--ds-pixel-tile-duration"), half);
      return { layout, tile, stagger: { amount: Math.max(0, half - tile), from: "random" as const } };
    };
    const revealTiming = () => ({
      tile: seconds("--ds-pixel-reveal-tile-duration"),
      stagger: { amount: seconds("--ds-pixel-reveal-stagger-duration"), from: "random" as const },
    });

    function geometry(height: number, covered: boolean) {
      const box = region!.getBoundingClientRect(), width = region!.clientWidth;
      const visibleStart = Math.max(0, -box.top), visibleEnd = Math.min(height, innerHeight - box.top);
      if (visibleEnd <= visibleStart || !width) return false;
      const min = length("--ds-pixel-cell-min"), max = length("--ds-pixel-cell-max");
      // Telefone inicia em 24px; desktop em 32px. Sem crescimento proporcional à largura.
      let cell = Math.ceil(Math.max(min, Math.min(max, width < 640 ? length("--ds-space-xl") : length("--ds-pixel-cell-size"))));
      const count = () => Math.ceil(width / cell) * Math.ceil((visibleEnd - Math.floor(visibleStart / cell) * cell) / cell);
      while (count() > MAX_CELLS && cell < max) cell++;
      if (count() > MAX_CELLS) return false; // Viewport extremo: troca imediata, sem blocos gigantes.
      const top = Math.floor(visibleStart / cell) * cell;
      const columns = Math.ceil(width / cell), rows = Math.ceil((visibleEnd - top) / cell), bottom = top + rows * cell;
      Object.assign(grid!.style, { top: top + "px", gridTemplateColumns: "repeat(" + columns + ", " + cell + "px)", gridAutoRows: cell + "px" });
      before!.style.height = top + "px";
      Object.assign(after!.style, { top: bottom + "px", bottom: "0" });
      // Somente esta subárvore decorativa é gerenciada imperativamente. Fora do viewport,
      // duas superfícies completam a cobertura sem milhares de células invisíveis.
      const fragment = document.createDocumentFragment(), scale = number("--ds-pixel-scale-covered");
      tiles = Array.from({ length: columns * rows }, (_, index) => {
        const tile = document.createElement("span");
        tile.dataset.pixelTone = String(toneAt((top / cell) * columns + index));
        if (covered) { tile.style.opacity = "1"; tile.style.transform = "scale(" + scale + ")"; }
        fragment.append(tile); return tile;
      });
      grid!.replaceChildren(fragment);
      pixels = tiles.map(element => ({ element, progress: covered ? 1 : 0 }));
      return true;
    }
    const settle = () => {
      timeline?.kill(); timeline = undefined;
      cycle?.revert(); cycle = undefined;
      phase = "idle"; committed = undefined;
      body.inert = false; body.style.removeProperty("visibility");
      region.style.removeProperty("height"); region.style.removeProperty("overflow");
      overlay.style.visibility = "hidden"; veil.style.visibility = "hidden";
      grid.replaceChildren(); tiles = []; pixels = [];
      toneBags.clear();
      for (const element of [grid, before, after]) element.removeAttribute("style");
      region.dataset.pixelState = "idle";
    };
    const snap = () => {
      settle();
      const { request: next, value: current, onCommit: commit } = latest.current;
      if (next.area !== current) commit(next.area);
    };
    const beginReveal = () => {
      // A altura já terminou de mudar. As mesmas coordenadas mantêm seus tons na nova malha.
      if (!geometry(region.getBoundingClientRect().height, true)) { snap(); return; }
      body.style.removeProperty("visibility");
      veil.style.visibility = "hidden";
      phase = "reveal"; region.dataset.pixelState = phase;
      const { tile, stagger } = revealTiming();
      cycle?.add(() => {
        timeline = gsap.timeline({ onUpdate: paint, onComplete: settle });
        timeline.to(pixels, { progress: 0, duration: tile, stagger, ease: revealEase }, 0);
      });
    };
    const reveal = contextSafe(() => {
      if (phase !== "commit" || latest.current.value !== committed) return;
      if (latest.current.request.area !== latest.current.value) {
        committed = latest.current.request.area; latest.current.onCommit(committed); return;
      }
      const nextHeight = Math.max(body.getBoundingClientRect().height, parseFloat(getComputedStyle(region).minHeight) || 0);
      phase = "layout"; region.dataset.pixelState = phase;
      // Conciliação de altura preservada em 120ms, independente da duração de revelação.
      cycle?.add(() => {
        timeline = gsap.timeline({ onComplete: beginReveal });
        timeline.to(region, { height: nextHeight, duration: coverTiming().layout, ease }, 0);
      });
    });
    const change = contextSafe(() => {
      const { request: next, value: current } = latest.current;
      if (next.immediate || getReducedMotion() || document.hidden || !region.clientWidth || seconds("--ds-pixel-duration") <= 0) { snap(); return; }
      if (phase === "cover" || phase === "commit") return;
      if (next.area === current && phase !== "layout") { if (phase !== "idle") settle(); return; }
      if (phase === "layout") {
        timeline?.kill(); phase = "commit"; region.dataset.pixelState = phase;
        committed = next.area;
        if (committed !== current) latest.current.onCommit(committed); else reveal();
        return;
      }
      const interrupted = phase === "reveal";
      timeline?.kill();
      const height = region.getBoundingClientRect().height;
      region.style.height = height + "px"; region.style.overflow = "clip";
      if (!interrupted) toneBags.clear();
      if (!interrupted && !geometry(height, false)) { snap(); return; }
      body.inert = true; overlay.style.visibility = "visible";
      phase = "cover"; region.dataset.pixelState = phase;
      cycle ??= gsap.context(() => {}, region);
      const { tile, stagger } = coverTiming();
      cycle.add(() => {
        timeline = gsap.timeline({ onUpdate: paint, onComplete: () => {
          const target = latest.current.request.area;
          if (target === latest.current.value) { settle(); return; }
          // Sela as bordas subpixel atrás dos pixels, sem apagar seus tons antes do commit.
          veil.style.visibility = "visible";
          phase = "commit"; region.dataset.pixelState = phase; committed = target;
          body.style.visibility = "hidden";
          latest.current.onCommit(target);
        } });
        timeline.to(pixels, { progress: 1, duration: tile, stagger, ease }, 0);
      });
    });
    controller.current = { request: change, rendered: reveal };
    const abort = new AbortController();
    window.addEventListener("resize", snap, { signal: abort.signal });
    window.addEventListener("scroll", () => { if (phase !== "idle") snap(); }, { signal: abort.signal, passive: true });
    document.addEventListener("visibilitychange", snap, { signal: abort.signal });
    region.addEventListener("keydown", snap, { signal: abort.signal });
    document.addEventListener("keydown", event => { if (event.key === "Tab" && phase !== "idle") snap(); }, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) snap(); });
    return () => { abort.abort(); unsubscribe(); settle(); controller.current = null; };
  }, { scope: root });
  useLayoutEffect(() => { controller.current?.request(); }, [request]);
  useLayoutEffect(() => { controller.current?.rendered(); }, [value]);
  return <div ref={root} data-pixel-state="idle" className="mcp-area-transition">
    <div data-pixel-content>{children}</div>
    <div data-pixel-overlay aria-hidden="true" className="mcp-pixel-grid">
      <div data-pixel-before /><div data-pixel-cells /><div data-pixel-after /><div data-pixel-veil />
    </div>
  </div>;
}
