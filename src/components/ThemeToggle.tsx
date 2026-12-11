"use client";

import { useSyncExternalStore } from "react";
import { getServerThemePreference, getThemePreference, setThemePreference, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import messages from "@/utils/pt-BR.json";

const options: { value: ThemePreference; label: string; path: string }[] = [
  { value: "light", label: messages.PLATFORM_THEME_LIGHT, path: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" },
  { value: "dark", label: messages.PLATFORM_THEME_DARK, path: "M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z" },
  { value: "system", label: messages.PLATFORM_THEME_SYSTEM, path: "M3 4h18v13H3V4Zm5 17h8m-4-4v4" },
];

export function ThemeToggle() {
  const preference = useSyncExternalStore(subscribeToTheme, getThemePreference, getServerThemePreference);

  return (
    <fieldset data-theme-control className="flex max-w-full flex-wrap gap-ds-xs rounded-panel border-border bg-background p-ds-xs [border-width:var(--ds-border-width)]">
      <legend className="sr-only">{messages.PLATFORM_THEME_LABEL}</legend>
      {options.map(({ value, label, path }) => (
        <button
          key={value}
          type="button"
          aria-pressed={preference === value}
          aria-label={label}
          title={label}
          onClick={(event) => setThemePreference(value, event.currentTarget)}
          className={`ds-press inline-flex min-h-(--ds-target-min) min-w-(--ds-target-min) items-center justify-center gap-ds-sm rounded-card px-ds-sm py-ds-sm text-caption xl:px-ds-md ${preference === value ? "bg-primary text-primary-foreground shadow-raised" : "text-muted-foreground pointer-fine:hover:bg-surface pointer-fine:hover:text-foreground"}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`size-ds-lg shrink-0 ${preference === value ? "ds-icon-enter" : ""}`}>
            <path d={path} />
          </svg>
          <span className="hidden xl:inline">{label}</span>
        </button>
      ))}
    </fieldset>
  );
}
