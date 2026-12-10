"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavigationLinkProps {
  href: string;
  children: ReactNode;
}

export function NavigationLink({ href, children }: NavigationLinkProps) {
  const isActive = usePathname() === href;

  return (
    <Link
      href={href}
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
