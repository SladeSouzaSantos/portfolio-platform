import Link from "next/link";
import { modules } from "@/data/modules";
import messages from "@/utils/pt-BR.json";

export function Navigation() {
  return (
    <nav aria-label={messages.PLATFORM_NAVIGATION_LABEL}>
      <ul>
        <li>
          <Link href="/">{messages.PLATFORM_HOME_LINK}</Link>
        </li>
        {modules.map((module) => (
          <li key={module.href}>
            <Link href={module.href}>{module.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
