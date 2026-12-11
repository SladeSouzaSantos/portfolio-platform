import Link from "next/link";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";

export function CareerContext() {
  return (
    <div className="min-w-0 space-y-ds-lg xl:max-w-[calc(var(--ds-space-4xl)*6)] xl:space-y-ds-2xl">
      <header data-intro-block className="flex items-start gap-ds-lg xl:block xl:space-y-ds-md">
        <span className="inline-flex size-ds-3xl items-center justify-center rounded-panel bg-primary text-primary-foreground shadow-raised">
          <AssistantIcon name="assistant" />
        </span>
        <div className="min-w-0 space-y-ds-sm">
          <h1 id="page-title" className="text-heading-md font-semibold text-foreground sm:text-heading-xl">
            {messages.AI_NAME}
          </h1>
          <p lang="en" className="text-caption text-muted-foreground">{messages.AI_SUBTITLE}</p>
          <p className="text-caption font-medium text-primary xl:hidden">{messages.AI_DEMO_TITLE}</p>
        </div>
      </header>

      <details data-intro-block className="group space-y-ds-md text-muted-foreground">
        <summary className="min-h-(--ds-target-min) w-fit rounded-control py-ds-sm text-caption text-link underline underline-offset-(--ds-focus-offset)">{messages.AI_ABOUT_ASSISTANT}</summary>
        <p className="font-mono text-metadata">{messages.AI_AUDIENCE}</p>
        <p className="text-body">{messages.AI_DESCRIPTION}</p>
        <div className="space-y-ds-sm text-caption xl:hidden">
          <p>{messages.AI_DEMO_MESSAGE}</p>
          <p>{messages.AI_COMPOSER_DEMO_DESCRIPTION}</p>
        </div>
      </details>

      <aside
        data-intro-block
        aria-labelledby="career-demo-title"
        className="hidden space-y-ds-sm rounded-panel border-border bg-surface p-ds-lg [border-width:var(--ds-border-width)] xl:block"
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
