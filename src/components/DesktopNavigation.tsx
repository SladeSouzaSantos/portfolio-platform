"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(useGSAP, CustomEase);

export function DesktopNavigation({ children, label }: { children: ReactNode; label: string }) {
  const root = useRef<HTMLElement>(null);
  const move = useRef<((animate: boolean) => void) | null>(null);
  const pathname = usePathname();

  useGSAP((_, contextSafe) => {
    if (!contextSafe) return;
    const element = root.current;
    const pill = element?.querySelector<HTMLElement>("[data-navigation-indicator]");
    if (!element || !pill) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const style = getComputedStyle(element);
    const ease = CustomEase.create("platform-navigation", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    let positioned = false;
    let geometryKey = "";
    let positionedHref = "";
    let moving = false;
    const position = contextSafe((animate: boolean, force = false) => {
      const active = element.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!active || !element.offsetWidth) {
        gsap.killTweensOf(pill);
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
      gsap.killTweensOf(pill);
      moving = animate && positioned && !reduced.matches;
      const value = getComputedStyle(element).getPropertyValue("--ds-nav-duration").trim();
      const duration = Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
      element.dataset.navState = moving ? "moving" : "ready";
      if (moving) gsap.to(pill, { ...geometry, duration, ease, onComplete: () => { moving = false; element.dataset.navState = "ready"; } });
      else gsap.set(pill, geometry);
      positioned = true;
      element.dataset.navReady = "true";
    });
    move.current = position;
    position(false);
    const observer = new ResizeObserver(() => position(false));
    observer.observe(element);
    const controller = new AbortController();
    document.fonts.addEventListener("loadingdone", () => position(false), { signal: controller.signal });
    reduced.addEventListener("change", () => position(false, true), { signal: controller.signal });
    return () => { controller.abort(); observer.disconnect(); move.current = null; delete element.dataset.navReady; delete element.dataset.navState; };
  }, { scope: root });

  useLayoutEffect(() => {
    if (root.current) root.current.dataset.navState = "pending";
    // O RAF retoma depois da captura nativa; a timeline não consome sua duração no snapshot.
    const frame = requestAnimationFrame(() => move.current?.(true));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return <nav ref={root} aria-label={label} className="ds-desktop-nav"><span data-navigation-indicator aria-hidden="true" />{children}</nav>;
}
