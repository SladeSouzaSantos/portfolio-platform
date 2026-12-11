import { Navigation } from "@/components/Navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ResponsiveNavigation } from "@/components/ResponsiveNavigation";
import { AmbientMotionToggle } from "@/components/AmbientMotionToggle";
import messages from "@/utils/pt-BR.json";

export function Sidebar() {
  return (
    <aside
      aria-label={messages.PLATFORM_SIDEBAR_LABEL}
      className="border-border bg-surface [border-block-end-width:var(--ds-border-width)]"
    >
      <div className="relative mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-ds-lg px-ds-lg pb-ds-lg sm:px-ds-2xl lg:px-ds-3xl">
        <div className="hidden xl:block"><Navigation enhanced /></div>
        <ResponsiveNavigation><Navigation /></ResponsiveNavigation>
        <div className="relative flex items-center gap-ds-sm">
          <details data-motion-preferences>
            <summary title={messages.PLATFORM_MOTION_PREFERENCES} className="inline-flex size-(--ds-target-min) list-none items-center justify-center rounded-control border-control-border text-muted-foreground [border-width:var(--ds-border-width)] hover:bg-background hover:text-foreground [&::-webkit-details-marker]:hidden">
              <span className="sr-only">{messages.PLATFORM_MOTION_PREFERENCES}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" focusable="false" className="size-ds-xl">
                <path d="M3 6c3-4 6 4 9 0s6 4 9 0M3 12c3-4 6 4 9 0s6 4 9 0M3 18c3-4 6 4 9 0s6 4 9 0" />
              </svg>
            </summary>
            <div className="absolute end-0 top-full z-50 mt-ds-sm w-max max-w-[calc(100vw-var(--ds-space-2xl))] rounded-control border-border bg-surface p-ds-sm shadow-overlay [border-width:var(--ds-border-width)]">
              <AmbientMotionToggle />
            </div>
          </details>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
