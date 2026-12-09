import Link from "next/link";
import type { PortfolioModule } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

interface ModulePageProps {
  module: PortfolioModule;
}

export function ModulePage({ module }: ModulePageProps) {
  return (
    <>
      <h1 id="page-title">{module.name}</h1>
      <p lang="en">{module.subtitle}</p>
      <p>{module.description}</p>
      <Link href="/">{messages.PLATFORM_BACK_TO_HOME}</Link>
    </>
  );
}
