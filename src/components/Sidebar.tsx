import { Navigation } from "@/components/Navigation";
import messages from "@/utils/pt-BR.json";

export function Sidebar() {
  return (
    <aside
      aria-label={messages.PLATFORM_SIDEBAR_LABEL}
      className="border-border bg-surface [border-block-end-width:var(--ds-border-width)]"
    >
      <div className="mx-auto w-full max-w-7xl px-ds-lg pb-ds-lg sm:px-ds-2xl lg:px-ds-3xl">
        <Navigation />
      </div>
    </aside>
  );
}
