"use client";

import { useId, type Ref } from "react";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";

interface MessageComposerProps {
  value: string;
  description: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
  invalid?: boolean;
  feedback?: string;
  onValueChange?: (value: string) => void;
  onSend?: (value: string) => void;
}

export function MessageComposer({
  value, description, disabled = false, inputRef, invalid = false, feedback, onValueChange, onSend,
}: MessageComposerProps) {
  const id = useId();
  const unavailable = disabled || !onValueChange || !onSend;

  return (
    <form
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!unavailable) onSend?.(value);
      }}
      className="space-y-ds-lg rounded-overlay border-border bg-surface p-ds-lg shadow-raised [border-width:var(--ds-border-width)] sm:p-ds-xl"
    >
      <h2 id={`${id}-title`} className="text-heading-sm font-semibold text-foreground">
        {messages.AI_COMPOSER_TITLE}
      </h2>
      <p id={`${id}-description`} className="text-caption text-muted-foreground">{description}</p>
      <div className="space-y-ds-sm">
        <label htmlFor={`${id}-question`} className="block text-body font-medium text-foreground">
          {messages.AI_QUESTION_LABEL}
        </label>
        <textarea
          ref={inputRef}
          id={`${id}-question`}
          name="question"
          value={value}
          onChange={(event) => onValueChange?.(event.target.value)}
          disabled={unavailable}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-description ${id}-privacy${feedback ? ` ${id}-feedback` : ""}`}
          placeholder={messages.AI_QUESTION_PLACEHOLDER}
          className="block min-h-(--ds-target-min) w-full resize-y rounded-control border-control-border bg-background px-ds-lg py-ds-md text-body text-foreground [border-width:var(--ds-border-width)] placeholder:text-muted-foreground focus-visible:outline-solid focus-visible:outline-(length:--ds-focus-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--ds-focus-offset) disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
        />
      </div>
      <p
        id={`${id}-feedback`}
        role="status"
        aria-atomic="true"
        className={feedback ? `text-caption ${invalid ? "text-error" : "text-info"}` : "sr-only"}
      >
        {feedback}
      </p>
      <div className="flex flex-col gap-ds-lg sm:flex-row sm:items-start sm:justify-between">
        <p id={`${id}-privacy`} className="min-w-0 text-caption text-muted-foreground sm:flex-1">
          {messages.AI_PRIVACY_MESSAGE}
        </p>
        <button
          type="submit"
          disabled={unavailable}
          className="inline-flex min-h-(--ds-target-min) w-full items-center justify-center gap-ds-sm rounded-control border-control-border bg-primary px-ds-lg py-ds-md text-body font-semibold text-primary-foreground transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] enabled:hover:bg-primary-hover enabled:active:bg-primary-active disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground sm:w-auto"
        >
          {messages.AI_SEND_QUESTION}
          <AssistantIcon name="send" />
        </button>
      </div>
    </form>
  );
}
