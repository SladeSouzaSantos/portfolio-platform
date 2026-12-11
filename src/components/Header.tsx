import Link from "next/link";
import messages from "@/utils/pt-BR.json";

export function Header() {
  return (
    <header className="bg-surface">
      <a
        href="#main-content"
        className="sr-only rounded-control bg-primary font-medium text-primary-foreground no-underline focus:not-sr-only focus:absolute focus:start-ds-lg focus:top-ds-lg focus:z-50 focus:inline-flex focus:min-h-(--ds-target-min) focus:items-center focus:px-ds-lg focus:py-ds-md"
      >
        {messages.PLATFORM_SKIP_TO_CONTENT}
      </a>
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-ds-md px-ds-lg py-ds-sm sm:px-ds-2xl lg:px-ds-3xl xl:py-ds-xl">
        <Link
          href="/"
          className="inline-flex min-h-(--ds-target-min) items-center rounded-control text-heading-sm font-semibold text-foreground no-underline transition-colors duration-(--ds-duration-fast) ease-standard hover:text-primary active:text-primary-active"
        >
          {messages.PLATFORM_NAME}
        </Link>
        <p className="hidden font-mono text-caption text-muted-foreground xl:block">
          {messages.PLATFORM_HEADER_DESCRIPTION}
        </p>
      </div>
    </header>
  );
}
