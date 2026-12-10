import { ModuleCard } from "@/components/ModuleCard";
import { modules } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

export function ModuleNavigation() {
  return (
    <section aria-labelledby="modules-title" className="space-y-ds-xl">
      <div className="space-y-ds-sm">
        <h2 id="modules-title" tabIndex={-1} className="text-heading-md font-semibold">
          {messages.PLATFORM_MODULES_TITLE}
        </h2>
        <p className="text-muted-foreground">{messages.PLATFORM_MODULES_DESCRIPTION}</p>
      </div>
      <div className="grid gap-ds-xl sm:grid-cols-2 sm:[&>article:last-child]:col-span-2 lg:grid-cols-3 lg:[&>article:last-child]:col-span-1">
        {modules.map((module) => (
          <ModuleCard key={module.href} module={module} />
        ))}
      </div>
      <p className="text-caption text-muted-foreground">{messages.PLATFORM_ACCESS_NOTE}</p>
    </section>
  );
}
