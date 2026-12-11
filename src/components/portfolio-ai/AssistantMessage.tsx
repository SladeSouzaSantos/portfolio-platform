import { responseToPlainText, type CareerResponse } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { CopyResponseButton } from "./CopyResponseButton";
import { AssistantIcon } from "./AssistantIcon";

interface AssistantMessageProps {
  response: CareerResponse;
}

export function AssistantMessage({ response }: AssistantMessageProps) {
  const authorId = `${response.id}-author`;

  return (
    <article
      data-assistant-message
      aria-labelledby={authorId}
      className="me-auto w-full max-w-full space-y-ds-xl rounded-panel rounded-ss-control border-border bg-surface p-ds-lg text-foreground shadow-raised [border-width:var(--ds-border-width)] sm:max-w-[calc(100%-var(--ds-space-xl))] sm:p-ds-xl"
    >
      <header data-response-block className="flex flex-wrap items-center justify-between gap-ds-md">
        <div className="flex min-w-0 items-center gap-ds-sm sm:gap-ds-md">
          <span className="inline-flex size-(--ds-target-min) items-center justify-center rounded-panel bg-background text-primary"><AssistantIcon name="assistant" /></span>
          <div className="space-y-ds-xs">
            <h3 id={authorId} className="text-body font-medium text-primary">{response.author}</h3>
            <p className="text-caption text-muted-foreground">{messages.AI_RESPONSE_SUCCESS_TITLE}</p>
          </div>
        </div>
        <CopyResponseButton text={responseToPlainText(response)} />
      </header>

      <div className="space-y-ds-xl text-body">
        <p data-response-block className="whitespace-pre-wrap">{response.introduction}</p>
        {response.sections.map((section, index) => (
          <section data-response-block key={section.id} aria-labelledby={`${response.id}-${section.id}`} className="space-y-ds-md">
            <h4 data-motion-title={index === 0 ? "" : undefined} id={`${response.id}-${section.id}`} className="text-heading-sm font-semibold">
              {section.title}
            </h4>
            <p className="text-muted-foreground">{section.description}</p>
            <ul className="list-disc space-y-ds-md ps-ds-xl">
              {section.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
        <p data-response-block className="border-border pt-ds-lg text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]">
          {response.closing}
        </p>
      </div>
    </article>
  );
}
