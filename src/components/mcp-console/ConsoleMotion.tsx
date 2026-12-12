"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
gsap.registerPlugin(useGSAP, CustomEase);

export function ConsoleMotion({ children, identity, move = false }: { children: ReactNode; identity: string; move?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const element = root.current;
    if (!element || getReducedMotion()) return;
    const style = getComputedStyle(element), rawDuration = style.getPropertyValue("--ds-duration-slow").trim();
    const duration = Number.parseFloat(rawDuration) / (rawDuration.endsWith("ms") ? 1000 : 1);
    if (!duration) return;
    const ease = CustomEase.create("mcp-console-reveal", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const distance = move ? Number.parseFloat(style.getPropertyValue("--ds-space-xs")) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize) : 0;
    const animation = gsap.fromTo(element, { opacity: .85, y: distance }, { opacity: 1, y: 0, duration, ease, clearProps: "opacity,transform" });
    const finish = () => { animation.progress(1).pause(); };
    const abort = new AbortController();
    for (const type of ["pointerdown", "keydown", "focusin"]) element.addEventListener(type, finish, { signal: abort.signal });
    window.addEventListener("resize", finish, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    return () => { abort.abort(); unsubscribe(); };
  }, { scope: root, dependencies: [identity, move], revertOnUpdate: true });
  return <div ref={root} data-console-motion>{children}</div>;
}
