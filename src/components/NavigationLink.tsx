"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { modules } from "@/data/modules";
import { finishThemeTransition } from "@/lib/theme-transition";

interface NavigationLinkProps {
  href: string;
  children: ReactNode;
  enhanced?: boolean;
}

export function NavigationLink({ href, children, enhanced = false }: NavigationLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href;
  const order = ["/", ...modules.map((item) => item.href)];

  return (
    <Link
      href={href}
      transitionTypes={[order.indexOf(href) < order.indexOf(pathname) ? "platform-back" : "platform-forward"]}
      onNavigate={() => finishThemeTransition()}
      data-navigation-link={enhanced || undefined}
      aria-current={isActive ? "page" : undefined}
      className={`inline-flex min-h-(--ds-target-min) items-center rounded-control px-ds-lg py-ds-sm text-caption no-underline transition-colors duration-(--ds-duration-fast) ease-standard active:bg-primary-active active:text-primary-foreground ${
        isActive
          ? "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}
