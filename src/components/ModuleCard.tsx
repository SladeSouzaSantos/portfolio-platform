import Link from "next/link";
import type { PortfolioModule } from "@/data/modules";

interface ModuleCardProps {
  module: PortfolioModule;
}

export function ModuleCard({ module }: ModuleCardProps) {
  return (
    <article aria-labelledby={`${module.href.slice(1)}-title`}>
      <h3 id={`${module.href.slice(1)}-title`}>{module.name}</h3>
      <p lang="en">{module.subtitle}</p>
      <p>{module.description}</p>
      <Link href={module.href}>{module.accessLabel}</Link>
    </article>
  );
}
