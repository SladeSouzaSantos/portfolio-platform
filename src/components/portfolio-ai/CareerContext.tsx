import Link from "next/link";
import messages from "@/utils/pt-BR.json";

export function CareerContext() {
  return (
    <div className="min-w-0 space-y-ds-2xl xl:max-w-[calc(var(--ds-space-4xl)*6)]">
      <header className="space-y-ds-sm">
        <h1 id="page-title" className="text-heading-lg font-semibold text-foreground sm:text-heading-xl">
          {messages.AI_NAME}
        </h1>
        <p lang="en" className="text-caption text-muted-foreground">{messages.AI_SUBTITLE}</p>
      </header>

      <div className="space-y-ds-md text-muted-foreground">
        <p className="font-mono text-metadata">{messages.AI_AUDIENCE}</p>
        <p className="text-body">{messages.AI_DESCRIPTION}</p>
      </div>

      <aside
        aria-labelledby="career-demo-title"
        className="space-y-ds-sm border-border pt-ds-xl [border-block-start-width:var(--ds-border-width)]"
      >
        <h2 id="career-demo-title" className="text-body font-medium text-primary">
          {messages.AI_DEMO_TITLE}
        </h2>
        <p className="text-caption text-muted-foreground">{messages.AI_DEMO_MESSAGE}</p>
        <p className="text-caption text-muted-foreground">{messages.AI_COMPOSER_DEMO_DESCRIPTION}</p>
      </aside>

      <Link
        href="/"
        className="inline-flex min-h-(--ds-target-min) items-center rounded-control text-caption text-link underline underline-offset-(--ds-focus-offset) transition-colors duration-(--ds-duration-fast) ease-standard pointer-fine:hover:text-link-hover"
      >
        {messages.PLATFORM_BACK_TO_HOME}
      </Link>
    </div>
  );
}
