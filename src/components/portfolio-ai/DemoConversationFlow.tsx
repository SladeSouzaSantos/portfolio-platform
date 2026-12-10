"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import messages from "@/utils/pt-BR.json";
import { MessageComposer } from "./MessageComposer";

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
    <div className="flex min-w-0 flex-col gap-ds-2xl">
      <div className="flex flex-wrap items-center justify-between gap-ds-lg">
        <p className="font-mono text-metadata text-muted-foreground">
          {hasConversation ? messages.AI_CONVERSATION_TITLE : messages.AI_START_CONVERSATION_LABEL}
        </p>
        <button
          type="button"
          onClick={resetConversation}
          className="inline-flex min-h-(--ds-target-min) w-full items-center justify-center rounded-control border-control-border bg-surface px-ds-lg py-ds-sm text-caption text-primary transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] pointer-fine:hover:bg-muted pointer-fine:hover:text-primary-hover active:text-primary-active sm:w-auto sm:min-w-[calc(var(--ds-space-4xl)*2+var(--ds-space-2xl))]"
        >
          {messages.AI_NEW_CONVERSATION}
        </button>
      </div>

      {hasConversation ? children : (
        <>
          <section aria-labelledby={titleId} className="space-y-ds-xl">
            <h2 id={titleId} className="text-heading-lg font-semibold text-foreground sm:text-heading-xl">
              {messages.AI_EMPTY_CONVERSATION_TITLE}
            </h2>
            <p className="text-body-lg text-muted-foreground">{messages.AI_EMPTY_CONVERSATION_MESSAGE}</p>
          </section>
          <button
            type="button"
            onClick={() => {
              setDraft(question);
              setFeedback(null);
              inputRef.current?.focus();
            }}
            className="flex min-h-(--ds-target-min) w-full flex-col gap-ds-sm rounded-card border-control-border bg-surface p-ds-lg text-start transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] pointer-fine:hover:border-primary pointer-fine:hover:text-primary-hover active:text-primary-active sm:p-ds-xl"
          >
            <span className="font-mono text-metadata text-muted-foreground">{messages.AI_DEMO_QUESTION_LABEL}</span>
            <span className="text-body-lg text-primary">{question}</span>
          </button>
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
