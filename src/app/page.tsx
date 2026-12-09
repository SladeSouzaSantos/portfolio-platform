import { ModuleCard } from "@/components/ModuleCard";
import { modules } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

export default function Home() {
  return (
    <>
      <h1 id="page-title">{messages.PLATFORM_NAME}</h1>
      <p>{messages.PLATFORM_DESCRIPTION}</p>
      <section aria-labelledby="modules-title">
        <h2 id="modules-title">{messages.PLATFORM_MODULES_TITLE}</h2>
        {modules.map((module) => (
          <ModuleCard key={module.href} module={module} />
        ))}
      </section>
    </>
  );
}
