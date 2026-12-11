"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import messages from "@/utils/pt-BR.json";
import { MessageComposer } from "./MessageComposer";
import { AssistantIcon } from "./AssistantIcon";

interface DemoConversationFlowProps {
  question: string;
  children: ReactNode;
}

type Feedback = "empty" | "unsupported" | "shown" | "reset" | null;

const feedbackMessages = {
  empty: messages.AI_INPUT_EMPTY_MESSAGE,
  unsupported: messages.AI_DEMO_QUESTION_UNAVAILABLE,
  shown: messages.AI_DEMO_RESPONSE_SHOWN,
  reset: messages.AI_NEW_CONVERSATION_SUCCESS_TITLE,
};

export function DemoConversationFlow({ question, children }: DemoConversationFlowProps) {
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [hasConversation, setHasConversation] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  function sendQuestion(value: string) {
    const submittedQuestion = value.trim();

    if (!submittedQuestion) {
      setFeedback("empty");
    } else if (submittedQuestion !== question) {
      setFeedback("unsupported");
    } else {
      setHasConversation(true);
      setDraft("");
      setFeedback("shown");
    }

    inputRef.current?.focus();
  }

  function resetConversation() {
    setHasConversation(false);
    setDraft("");
    setFeedback("reset");
    inputRef.current?.focus();
  }

  return (
    <div data-chat-shell className="ds-chat-shell flex min-w-0 flex-col gap-ds-xl rounded-overlay border-border p-ds-lg shadow-raised [border-width:var(--ds-border-width)] sm:p-ds-xl">
      <header data-intro-block className="flex flex-wrap items-center justify-between gap-ds-sm border-border pb-ds-lg [border-block-end-width:var(--ds-border-width)]">
        <p className="rounded-pill bg-background px-ds-md py-ds-sm font-mono text-metadata text-muted-foreground">
          {hasConversation ? messages.AI_CONVERSATION_TITLE : messages.AI_START_CONVERSATION_LABEL}
        </p>
        <button
          type="button"
          onClick={resetConversation}
          className="ds-press ms-auto inline-flex min-h-(--ds-target-min) items-center justify-center gap-ds-sm rounded-card px-ds-md py-ds-sm text-caption text-primary pointer-fine:hover:bg-muted pointer-fine:hover:text-primary-hover active:text-primary-active"
        >
          <AssistantIcon name="reset" />
          {messages.AI_NEW_CONVERSATION}
        </button>
      </header>

      {hasConversation ? children : (
        <>
          <section data-intro-block aria-labelledby={titleId} className="space-y-ds-lg">
            <h2 data-motion-title id={titleId} className="text-heading-md font-semibold text-foreground sm:text-heading-lg">
              {messages.AI_EMPTY_CONVERSATION_TITLE}
            </h2>
            <p className="text-body-lg text-muted-foreground">{messages.AI_EMPTY_CONVERSATION_MESSAGE}</p>
          </section>
          <div data-intro-block>
            <button
              type="button"
              onClick={() => {
                setDraft(question);
                setFeedback(null);
                inputRef.current?.focus();
              }}
              className="ds-press group flex min-h-(--ds-target-min) w-full items-center justify-between gap-ds-lg rounded-panel border-control-border bg-background p-ds-lg text-start [border-width:var(--ds-border-width)] pointer-fine:hover:border-primary pointer-fine:hover:text-primary-hover active:text-primary-active sm:p-ds-xl"
            >
              <span className="flex min-w-0 flex-col gap-ds-sm">
                <span className="font-mono text-metadata text-muted-foreground">{messages.AI_DEMO_QUESTION_LABEL}</span>
                <span className="text-body text-primary sm:text-body-lg">{question}</span>
              </span>
              <span className="text-primary transition-transform duration-(--ds-duration-fast) ease-standard pointer-fine:group-hover:translate-x-ds-xs motion-reduce:transform-none"><AssistantIcon name="arrow" /></span>
            </button>
          </div>
        </>
      )}

      <MessageComposer
        value={draft}
        description={messages.AI_COMPOSER_DEMO_DESCRIPTION}
        inputRef={inputRef}
        invalid={feedback === "empty"}
        feedback={feedback ? feedbackMessages[feedback] : undefined}
        announceOnly={feedback === "shown" || feedback === "reset"}
        onValueChange={(value) => {
          setDraft(value);
          setFeedback(null);
        }}
        onSend={sendQuestion}
      />
    </div>
  );
}
