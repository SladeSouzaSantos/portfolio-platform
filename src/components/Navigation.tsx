import { NavigationLink } from "@/components/NavigationLink";
import { modules } from "@/data/modules";
import messages from "@/utils/pt-BR.json";
import { DesktopNavigation } from "./DesktopNavigation";

export function Navigation({ enhanced = false }: { enhanced?: boolean }) {
  const content = (
      <ul className="flex flex-wrap gap-ds-xs">
        <li data-expanding-item>
          <NavigationLink enhanced={enhanced} href="/">{messages.PLATFORM_HOME_LINK}</NavigationLink>
        </li>
        {modules.map((module) => (
          <li key={module.href} data-expanding-item>
            <NavigationLink enhanced={enhanced} href={module.href}>{module.name}</NavigationLink>
          </li>
        ))}
      </ul>
  );
  return enhanced ? <DesktopNavigation label={messages.PLATFORM_NAVIGATION_LABEL}>{content}</DesktopNavigation> : <nav aria-label={messages.PLATFORM_NAVIGATION_LABEL}>{content}</nav>;
}
