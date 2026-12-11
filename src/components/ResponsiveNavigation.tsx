"use client";

import { useRef, type ReactNode } from "react";
import messages from "@/utils/pt-BR.json";

interface ResponsiveNavigationProps {
  children: ReactNode;
}

export function ResponsiveNavigation({ children }: ResponsiveNavigationProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  function closeNavigation() {
    if (detailsRef.current) detailsRef.current.open = false;
  }

  return (
    <details
      ref={detailsRef}
      className="xl:hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape" && detailsRef.current?.open) {
          event.preventDefault();
          closeNavigation();
          summaryRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeNavigation();
      }}
    >
      <summary
        ref={summaryRef}
        className="min-h-(--ds-target-min) cursor-pointer content-center rounded-control border-control-border bg-background px-ds-lg py-ds-sm text-caption text-foreground [border-width:var(--ds-border-width)] pointer-fine:hover:bg-muted"
      >
        {messages.PLATFORM_MENU}
      </summary>
      <div
        className="absolute inset-x-ds-lg top-full z-20 rounded-panel border-border bg-surface p-ds-sm shadow-overlay [border-width:var(--ds-border-width)] sm:inset-x-ds-2xl lg:inset-x-ds-3xl [&_a]:w-full [&_ul]:flex-col"
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          if (event.target instanceof Element && event.target.closest("a[href]")) {
            closeNavigation();
            summaryRef.current?.focus();
          }
        }}
      >
        {children}
      </div>
    </details>
  );
}
