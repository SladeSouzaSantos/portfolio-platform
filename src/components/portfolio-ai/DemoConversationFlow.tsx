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
    <div className="space-y-ds-2xl">
      <button
        type="button"
        onClick={resetConversation}
        className="inline-flex min-h-(--ds-target-min) items-center justify-center rounded-control border-control-border bg-surface px-ds-lg py-ds-md text-body font-medium text-primary transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] hover:bg-muted active:bg-muted"
      >
        {messages.AI_NEW_CONVERSATION}
      </button>

      {hasConversation ? children : (
        <section aria-labelledby={titleId} className="space-y-ds-lg">
          <h2 id={titleId} className="text-heading-md font-semibold text-foreground">
            {messages.AI_EMPTY_CONVERSATION_TITLE}
          </h2>
          <p className="text-body text-muted-foreground">{messages.AI_DESCRIPTION}</p>
          <p className="text-body text-muted-foreground">{messages.AI_EMPTY_CONVERSATION_MESSAGE}</p>
          <button
            type="button"
            onClick={() => {
              setDraft(question);
              setFeedback(null);
              inputRef.current?.focus();
            }}
            className="inline-flex min-h-(--ds-target-min) w-full items-center rounded-panel border-control-border bg-surface p-ds-lg text-start text-body font-medium text-primary transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] hover:bg-muted active:bg-muted"
          >
            {question}
          </button>
        </section>
      )}

      <MessageComposer
        value={draft}
        description={messages.AI_COMPOSER_DEMO_DESCRIPTION}
        inputRef={inputRef}
        invalid={feedback === "empty"}
        feedback={feedback ? feedbackMessages[feedback] : undefined}
        onValueChange={(value) => {
          setDraft(value);
          setFeedback(null);
        }}
        onSend={sendQuestion}
      />
    </div>
  );
}
