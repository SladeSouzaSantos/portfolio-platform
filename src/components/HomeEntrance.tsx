"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

gsap.registerPlugin(useGSAP, CustomEase);

export function HomeEntrance({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP((_, contextSafe) => {
    if (!contextSafe) return;
    const element = root.current;
    if (!element) return;
    const shell = element.closest<HTMLElement>("[data-route-shell]");
    const abort = new AbortController();
    let played = false;
    let timeline: gsap.core.Timeline | undefined;
    const finish = () => { played = true; if (timeline && timeline.progress() < 1) timeline.progress(1); element.dataset.homeMotion = "complete"; };
    const play = contextSafe(() => {
      if (played) return;
      if (getReducedMotion()) { finish(); return; }
      played = true;
      const style = getComputedStyle(element);
      const seconds = (token: string) => { const value = style.getPropertyValue(token).trim(); return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1); };
      const distance = Number.parseFloat(style.getPropertyValue("--ds-motion-enter-distance")) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const ease = CustomEase.create("platform-home-entry", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      const targets = element.querySelectorAll("[data-home-intro] > *, [data-module-card]");
      const arrived = Boolean(shell?.dataset.routeState);
      element.dataset.homeMotion = "running";
      timeline = gsap.timeline({ onComplete: finish });
      const cards = element.querySelectorAll("[data-module-card]");
      const stagger = seconds("--ds-motion-stagger");
      if (arrived) {
        // A navegação já transporta a página inteira: nenhuma segunda entrada vertical.
        const duration = Math.min(seconds("--ds-motion-surface-duration"), Math.max(0, seconds("--ds-route-duration") - stagger * Math.max(0, cards.length - 1)));
        timeline.fromTo(cards, { opacity: .85 }, { opacity: 1, duration, ease, stagger }, 0);
      } else {
        timeline.fromTo(element.querySelectorAll("[data-home-intro] > *"), { opacity: .85, y: distance / 2 }, { opacity: 1, y: 0, duration: seconds("--ds-motion-text-duration"), ease, stagger }, 0);
        timeline.fromTo(cards, { opacity: .85, y: distance }, { opacity: 1, y: 0, duration: seconds("--ds-motion-surface-duration"), ease, stagger }, stagger);
      }
      timeline.set(targets, { clearProps: "opacity,transform" });
    });
    const frame = requestAnimationFrame(() => {
      if (!shell?.dataset.routeState) play();
      else if (shell.dataset.routeState !== "transitioning") finish();
    });
    shell?.addEventListener("platform-page-arriving", play, { signal: abort.signal });
    shell?.addEventListener("platform-page-presented", finish, { signal: abort.signal });
    for (const type of ["pointerdown", "keydown", "focusin"]) element.addEventListener(type, finish, { signal: abort.signal });
    window.addEventListener("resize", finish, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    return () => { cancelAnimationFrame(frame); abort.abort(); unsubscribe(); };
  }, { scope: root });
  return <div ref={root} data-home-motion="idle" className="space-y-ds-4xl">{children}</div>;
}
