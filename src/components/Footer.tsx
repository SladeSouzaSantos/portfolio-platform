import Link from "next/link";
import messages from "@/utils/pt-BR.json";
import { AmbientMotionToggle } from "./AmbientMotionToggle";

export function Footer() {
  return (
    <footer className="border-border bg-surface [border-block-start-width:var(--ds-border-width)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-ds-sm px-ds-lg py-ds-xl sm:flex-row sm:items-center sm:justify-between sm:gap-ds-xl sm:px-ds-2xl lg:px-ds-3xl">
        <Link
          href="/"
          className="inline-flex min-h-(--ds-target-min) items-center self-start rounded-control font-semibold text-foreground no-underline transition-colors duration-(--ds-duration-fast) ease-standard hover:text-primary active:text-primary-active"
        >
          {messages.PLATFORM_NAME}
        </Link>
        <AmbientMotionToggle />
        <p className="text-caption text-muted-foreground">
          {messages.PLATFORM_FOOTER_DESCRIPTION}
        </p>
      </div>
    </footer>
  );
}
