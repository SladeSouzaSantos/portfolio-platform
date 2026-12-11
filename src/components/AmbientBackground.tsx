"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { modules } from "@/data/modules";
import { finishThemeTransition } from "@/lib/theme-transition";

export function AmbientBackground() {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const activeModule = modules.find((item) => item.href === pathname)?.dataModule;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    // A composição CSS já existe no SSR; o renderer não faz parte do carregamento crítico.
    const idle = setTimeout(() => {
      void import("@/lib/ambient-renderer").then(({ createAmbientRenderer }) => {
        if (!disposed) cleanup = createAmbientRenderer(element);
      }).catch(() => { element.dataset.ambientState = "fallback"; });
    }, 0);
    return () => { disposed = true; clearTimeout(idle); cleanup?.(); };
  }, []);

  useEffect(() => {
    finishThemeTransition();
    return finishThemeTransition;
  }, [pathname]);

  return <div ref={root} data-ambient-background data-module={activeModule} className="ds-ambient" aria-hidden="true" />;
}
