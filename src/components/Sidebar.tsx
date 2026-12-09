import { Navigation } from "@/components/Navigation";
import messages from "@/utils/pt-BR.json";

export function Sidebar() {
  return (
    <aside aria-label={messages.PLATFORM_SIDEBAR_LABEL}>
      <Navigation />
    </aside>
  );
}
