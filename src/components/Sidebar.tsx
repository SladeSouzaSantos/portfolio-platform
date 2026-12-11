import { Navigation } from "@/components/Navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ResponsiveNavigation } from "@/components/ResponsiveNavigation";
import { AppearancePreferences } from "@/components/AppearancePreferences";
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
          <ThemeToggle />
          <AppearancePreferences />
        </div>
      </div>
    </aside>
  );
}
