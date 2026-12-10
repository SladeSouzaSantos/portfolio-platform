import { ModuleNavigation } from "@/components/ModuleNavigation";
import { PlatformIntro } from "@/components/PlatformIntro";

export default function Home() {
  return (
    <div className="space-y-ds-4xl">
      <PlatformIntro />
      <ModuleNavigation />
    </div>
  );
}
