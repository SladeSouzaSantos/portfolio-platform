"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
gsap.registerPlugin(useGSAP, CustomEase);

export function StudioMotion({ identity, children, busy = false }: { identity: string; children: ReactNode; busy?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const element = root.current;
    if (!element || getReducedMotion() || document.activeElement?.matches(":focus-visible") || (element.closest("[data-assembly-state]")?.getAttribute("data-assembly-state") ?? "idle") !== "idle") return;
    const style = getComputedStyle(element), raw = style.getPropertyValue("--ds-duration-normal").trim();
    const ease = CustomEase.create("knowledge-studio-enter", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const tween = gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1), ease, clearProps: "opacity" });
    const finish = () => { tween.progress(1).pause(); };
    const abort = new AbortController();
    for (const event of ["focusin", "pointerdown", "keydown"]) element.addEventListener(event, finish, { signal: abort.signal });
    window.addEventListener("resize", finish, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    return () => { abort.abort(); unsubscribe(); };
  }, { scope: root, dependencies: [identity], revertOnUpdate: true });
  return <div ref={root} data-studio-motion aria-busy={busy || undefined}>{children}</div>;
}
