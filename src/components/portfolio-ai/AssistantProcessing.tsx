import messages from "@/utils/pt-BR.json";
import { AssistantBubble } from "./AssistantBubble";
import { AssistantIcon } from "./AssistantIcon";

export interface AssistantProcessingProps {
  state?: "waiting" | "delayed";
  active?: boolean;
  announce?: boolean;
  embedded?: boolean;
}

export function AssistantProcessing({ state = "waiting", active = true, announce = true, embedded = false }: AssistantProcessingProps) {
  const title = state === "delayed" ? messages.AI_PROCESSING_DELAYED_TITLE : messages.AI_PROCESSING_TITLE;
  const description = state === "delayed" ? messages.AI_PROCESSING_DELAYED_MESSAGE : messages.AI_PROCESSING_MESSAGE;

  return (
    <AssistantBubble embedded={embedded} data-assistant-processing aria-label={embedded ? undefined : messages.AI_NAME}>
      <header className="flex items-center gap-ds-sm sm:gap-ds-md">
        <span className="inline-flex size-(--ds-target-min) items-center justify-center rounded-panel bg-background text-primary"><AssistantIcon name="assistant" /></span>
        <h3 className="text-body font-medium text-primary">{messages.AI_NAME}</h3>
      </header>
      <div className="flex items-start gap-ds-md">
        <span aria-hidden="true" data-active={active} className="ds-assistant-indicator mt-ds-xs shrink-0">
          {Array.from({ length: 16 }, (_, index) => <span key={index} />)}
        </span>
        <div className="space-y-ds-sm">
          <p role={announce ? "status" : undefined} aria-atomic={announce || undefined} className="text-body font-medium"><span key={state} className="ds-status-enter inline-block">{title}</span></p>
          <p className="text-caption text-muted-foreground">{description}</p>
        </div>
      </div>
    </AssistantBubble>
  );
}
