import Link from "next/link";
import type { PortfolioModule } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

interface ModuleCardProps {
  module: PortfolioModule;
}

export function ModuleCard({ module }: ModuleCardProps) {
  return (
    <article
      data-module={module.dataModule}
      aria-labelledby={`${module.href.slice(1)}-title`}
      className="flex h-full min-w-0 flex-col rounded-panel border-border bg-surface p-ds-xl shadow-raised [border-width:var(--ds-border-width)] transition-shadow duration-(--ds-duration-normal) ease-standard hover:shadow-overlay"
    >
      <div className="mb-ds-xl border-primary pb-ds-lg [border-block-end-width:var(--ds-border-width)]">
        <p className="inline-flex rounded-pill bg-background px-ds-md py-ds-xs text-caption font-medium text-primary">
          {module.accessType}
        </p>
      </div>
      <h3
        id={`${module.href.slice(1)}-title`}
        className="text-heading-sm font-semibold text-foreground"
      >
        {module.name}
      </h3>
      <p lang="en" className="mt-ds-sm font-mono text-caption text-muted-foreground">
        {module.subtitle}
      </p>
      <p className="mt-ds-xl text-body text-muted-foreground">{module.description}</p>
      <dl className="mt-ds-xl mb-ds-2xl text-caption">
        <dt className="font-medium text-foreground">{messages.PLATFORM_AUDIENCE_LABEL}</dt>
        <dd className="mt-ds-xs text-muted-foreground">{module.audience}</dd>
      </dl>
      <Link
        href={module.href}
        className="mt-auto inline-flex min-h-(--ds-target-min) items-center justify-between gap-ds-md rounded-control bg-primary px-ds-lg py-ds-md text-caption font-semibold text-primary-foreground no-underline transition-colors duration-(--ds-duration-fast) ease-standard hover:bg-primary-hover active:bg-primary-active"
      >
        {module.accessLabel}
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
