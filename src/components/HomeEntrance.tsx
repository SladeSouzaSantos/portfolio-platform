"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(useGSAP, CustomEase);

export function HomeEntrance({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP((_, contextSafe) => {
    if (!contextSafe) return;
    const element = root.current;
    if (!element) return;
    const shell = element.closest<HTMLElement>("[data-route-shell]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const abort = new AbortController();
    let played = false;
    let timeline: gsap.core.Timeline | undefined;
    const finish = () => { played = true; if (timeline && timeline.progress() < 1) timeline.progress(1); element.dataset.homeMotion = "complete"; };
    const play = contextSafe(() => {
      if (played) return;
      if (reduced.matches) { finish(); return; }
      played = true;
      const style = getComputedStyle(element);
      const seconds = (token: string) => { const value = style.getPropertyValue(token).trim(); return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1); };
      const distance = Number.parseFloat(style.getPropertyValue("--ds-motion-enter-distance")) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const ease = CustomEase.create("platform-home-entry", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      const targets = element.querySelectorAll("[data-home-intro] > *, [data-module-card]");
      const arrived = shell?.dataset.routeState === "ready";
      const opacity = arrived ? 1 : .85;
      element.dataset.homeMotion = "running";
      timeline = gsap.timeline({ onComplete: finish });
      timeline.fromTo(element.querySelectorAll("[data-home-intro] > *"), { opacity, y: distance / 2 }, { opacity: 1, y: 0, duration: seconds("--ds-motion-text-duration"), ease, stagger: seconds("--ds-motion-stagger") }, 0);
      timeline.fromTo(element.querySelectorAll("[data-module-card]"), { opacity, y: arrived ? distance / 2 : distance }, { opacity: 1, y: 0, duration: seconds("--ds-motion-surface-duration"), ease, stagger: seconds("--ds-motion-stagger") }, seconds("--ds-motion-stagger"));
      timeline.set(targets, { clearProps: "opacity,transform" });
    });
    const frame = requestAnimationFrame(() => { if (shell?.dataset.routeState !== "transitioning") play(); });
    shell?.addEventListener("platform-page-presented", play, { signal: abort.signal });
    for (const type of ["pointerdown", "keydown", "focusin"]) element.addEventListener(type, finish, { signal: abort.signal });
    window.addEventListener("resize", finish, { signal: abort.signal });
    reduced.addEventListener("change", finish, { signal: abort.signal });
    return () => { cancelAnimationFrame(frame); abort.abort(); };
  }, { scope: root });
  return <div ref={root} data-home-motion="idle" className="space-y-ds-4xl">{children}</div>;
}
