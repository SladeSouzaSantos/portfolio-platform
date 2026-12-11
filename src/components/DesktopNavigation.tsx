"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

export function DesktopNavigation({ children, label }: { children: ReactNode; label: string }) {
  const root = useRef<HTMLElement>(null);
  const move = useRef<((animate: boolean) => void) | null>(null);
  const pathname = usePathname();

  useLayoutEffect(() => {
    const element = root.current;
    const pill = element?.querySelector<HTMLElement>("[data-navigation-indicator]");
    if (!element || !pill) return;
    let animation: Animation | undefined;
    let positioned = false;
    let geometryKey = "";
    let positionedHref = "";
    let moving = false;
    const position = (animate: boolean, force = false) => {
      const active = element.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!active || !element.offsetWidth) {
        animation?.cancel();
        animation = undefined;
        positioned = false; moving = false; geometryKey = ""; positionedHref = "";
        delete element.dataset.navReady;
        element.dataset.navState = "ready";
        return;
      }
      const href = active.getAttribute("href") || "";
      if (!animate && !force && positioned && href !== positionedHref) return;
      const outer = element.getBoundingClientRect(), target = active.getBoundingClientRect();
      const geometry = { x: target.left - outer.left - element.clientLeft, y: target.top - outer.top - element.clientTop, width: target.width, height: target.height };
      const nextKey = JSON.stringify(geometry);
      if (positioned && geometryKey === nextKey && !force) { element.dataset.navState = moving ? "moving" : "ready"; return; }
      geometryKey = nextKey;
      positionedHref = href;
      const current = getComputedStyle(pill);
      const from = { transform: current.transform, width: current.width, height: current.height };
      animation?.cancel();
      animation = undefined;
      moving = animate && positioned && !getReducedMotion();
      const style = getComputedStyle(element);
      const value = style.getPropertyValue("--ds-nav-duration").trim();
      const duration = Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
      const to = { transform: `translate3d(${geometry.x}px, ${geometry.y}px, 0)`, width: `${geometry.width}px`, height: `${geometry.height}px` };
      Object.assign(pill.style, to);
      element.dataset.navState = moving ? "moving" : "ready";
      if (moving) {
        const next = pill.animate([from, to], { duration, easing: style.getPropertyValue("--ds-route-ease").trim() });
        animation = next;
        const page = document.getAnimations().find((item) => item.effect instanceof KeyframeEffect && item.effect.pseudoElement === "::view-transition-old(platform-page)");
        // Mesmo relógio e instante inicial dos snapshots; nenhum tempo é consumido na captura.
        if (page) void Promise.all([next.ready, page.ready]).then(() => {
          if (animation === next && page.startTime !== null) next.startTime = page.startTime;
        }).catch(() => {});
        void next.finished.then(() => {
          if (animation !== next) return;
          moving = false;
          element.dataset.navState = "ready";
        }).catch(() => {});
      }
      positioned = true;
      element.dataset.navReady = "true";
    };
    move.current = position;
    position(false);
    const observer = new ResizeObserver(() => position(false));
    observer.observe(element);
    const controller = new AbortController();
    document.fonts.addEventListener("loadingdone", () => position(false), { signal: controller.signal });
    document.addEventListener("platform-page-arriving", () => position(true, true), { signal: controller.signal });
    const unsubscribe = subscribeReducedMotion(() => position(false, true));
    return () => { controller.abort(); observer.disconnect(); unsubscribe(); animation?.cancel(); animation = undefined; move.current = null; delete element.dataset.navReady; delete element.dataset.navState; };
  }, []);

  useLayoutEffect(() => {
    if (root.current) root.current.dataset.navState = "pending";
    // Fallback para histórico e navegadores sem View Transitions.
    const frame = requestAnimationFrame(() => move.current?.(true));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return <nav ref={root} aria-label={label} className="ds-desktop-nav"><span data-navigation-indicator aria-hidden="true" />{children}</nav>;
}
