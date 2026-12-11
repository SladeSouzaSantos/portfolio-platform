import { ModuleNavigation } from "@/components/ModuleNavigation";
import { PlatformIntro } from "@/components/PlatformIntro";
import { HomeEntrance } from "@/components/HomeEntrance";

export default function Home() {
  return (
    <HomeEntrance>
      <PlatformIntro />
      <ModuleNavigation />
    </HomeEntrance>
  );
}
