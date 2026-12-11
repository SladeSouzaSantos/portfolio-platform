"use client";

import { useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getResolvedTheme, getServerResolvedTheme, setThemePreference, subscribeToTheme } from "@/lib/theme";
import messages from "@/utils/pt-BR.json";
import { getReducedMotion, getServerReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

gsap.registerPlugin(useGSAP, CustomEase);

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, getResolvedTheme, getServerResolvedTheme);
  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const root = useRef<HTMLButtonElement>(null);
  const change = useRef<(() => void) | null>(null);
  const requested = useRef<"light" | "dark" | null>(null);
  const maskId = useId();

  useGSAP(() => {
    const element = root.current;
    if (!element) return;
    const media = gsap.matchMedia();
    media.add({ reduced: "(prefers-reduced-motion: reduce)", all: "all" }, (context) => {
      const style = getComputedStyle(element);
      const value = style.getPropertyValue("--ds-switch-duration").trim();
      const duration = Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
      const ease = CustomEase.create("platform-theme-switch", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      // Relógio normalizado para buscar os extremos mesmo quando o token visual vale zero.
      const timeline = gsap.timeline({ paused: true, defaults: { duration: 1, ease } });
      timeline.fromTo("[data-switch-thumb]", { x: 0 }, { x: 44 }, 0);
      timeline.fromTo("[data-switch-cutout]", { x: 0, y: 0 }, { x: -10, y: 8 }, 0);
      timeline.fromTo("[data-switch-rays]", { opacity: 1, rotation: 0, svgOrigin: "22 22" }, { opacity: 0, rotation: 60, svgOrigin: "22 22" }, 0);
      timeline.fromTo("[data-switch-clouds]", { opacity: 1, y: 0 }, { opacity: 0, y: 6 }, 0);
      timeline.fromTo("[data-switch-stars]", { opacity: 0, y: -4 }, { opacity: 1, y: 0 }, 0);
      const update = () => {
        const dark = getResolvedTheme() === "dark";
        if (reduced || context.conditions?.reduced || duration <= 0) timeline.pause().progress(dark ? 1 : 0);
        else {
          timeline.timeScale(1 / duration);
          if (dark) timeline.play(); else timeline.reverse();
        }
      };
      timeline.progress(getResolvedTheme() === "dark" ? 1 : 0, true).pause();
      change.current = update;
      return () => { change.current = null; };
    });
    return () => media.revert();
  }, { scope: root, dependencies: [reduced], revertOnUpdate: true });

  useLayoutEffect(() => { requested.current = null; change.current?.(); }, [theme]);

  return (
    <button ref={root} data-theme-control type="button" role="switch" aria-checked={theme === "dark"}
      aria-label={messages.PLATFORM_THEME_SWITCH_LABEL}
      onClick={(event) => {
        const next = (requested.current ?? getResolvedTheme()) === "dark" ? "light" : "dark";
        requested.current = next;
        setThemePreference(next, event.currentTarget);
      }}
      className="ds-theme-switch rounded-pill focus-visible:outline-offset-(--ds-focus-offset)">
      <svg viewBox="0 0 88 44" fill="none" aria-hidden="true" focusable="false">
        <defs><mask id={maskId}><rect width="88" height="44" fill="white" /><circle data-switch-cutout cx="36" cy="10" r="8" fill="black" /></mask></defs>
        <g data-switch-clouds fill="var(--ds-switch-cloud)"><path d="M49 18c-2-7 9-10 12-4 7-2 12 3 9 7H51c-3 0-4-2-2-3Z" /><path d="M62 30c-2-5 5-8 8-4 5-2 9 2 7 5H63Z" /></g>
        <g data-switch-stars fill="var(--ds-switch-glyph)"><path d="m12 11 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm17 14 1.5 3 3 1.5-3 1-1.5 3-1-3-3-1 3-1.5Z" /><circle cx="30" cy="10" r="1" /><circle cx="9" cy="30" r="1" /></g>
        <g data-switch-thumb><circle cx="22" cy="22" r="17" fill="var(--ds-switch-thumb)" stroke="var(--ds-control-border)" strokeWidth="1" />
          <circle cx="22" cy="22" r="8" fill="var(--ds-switch-glyph)" mask={`url(#${maskId})`} />
          <g data-switch-rays stroke="var(--ds-switch-glyph)" strokeWidth="1.5" strokeLinecap="round"><path d="M22 9v2m0 22v2M9 22h2m22 0h2M13 13l1.5 1.5m15 15L31 31M13 31l1.5-1.5m15-15L31 13" /></g>
        </g>
      </svg>
    </button>
  );
}
