import { NavigationLink } from "@/components/NavigationLink";
import { modules } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

export function Navigation() {
  return (
    <nav aria-label={messages.PLATFORM_NAVIGATION_LABEL}>
      <ul className="flex flex-wrap gap-ds-xs">
        <li>
          <NavigationLink href="/">{messages.PLATFORM_HOME_LINK}</NavigationLink>
        </li>
        {modules.map((module) => (
          <li key={module.href}>
            <NavigationLink href={module.href}>{module.name}</NavigationLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
