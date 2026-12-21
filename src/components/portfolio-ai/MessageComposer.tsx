"use client";

import { useId, useSyncExternalStore, type Ref } from "react";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";

interface MessageComposerProps {
  value: string;
  description: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
  invalid?: boolean;
  feedback?: string;
  announceOnly?: boolean;
  onValueChange?: (value: string) => void;
  onSend?: (value: string) => void;
}

const subscribeToHydration = () => () => {};
const hydrated = () => true;
const beforeHydration = () => false;

export function MessageComposer({
  value, description, disabled = false, inputRef, invalid = false, feedback, announceOnly = false, onValueChange, onSend,
}: MessageComposerProps) {
  const id = useId();
  const interactive = useSyncExternalStore(subscribeToHydration, hydrated, beforeHydration);
  const unavailable = !interactive || disabled || !onValueChange || !onSend;

  return (
    <form
      data-intro-block
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!unavailable) onSend?.(value);
      }}
      className="flex min-w-0 flex-col gap-ds-lg rounded-panel border-control-border bg-surface p-ds-lg shadow-raised transition-[border-color,box-shadow] duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] focus-within:border-primary focus-within:shadow-overlay sm:p-ds-xl"
    >
      <h2 id={`${id}-title`} className="text-heading-sm font-semibold text-foreground">
        {messages.AI_COMPOSER_TITLE}
      </h2>
      <p id={`${id}-description`} className="sr-only">{description}</p>
      <div className="space-y-ds-sm">
        <label htmlFor={`${id}-question`} className="block text-caption text-foreground">
          {messages.AI_QUESTION_LABEL}
        </label>
        <textarea
          ref={inputRef}
          id={`${id}-question`}
          value={value}
          onChange={(event) => onValueChange?.(event.target.value)}
          disabled={unavailable}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-description ${id}-privacy${feedback ? ` ${id}-feedback` : ""}`}
          placeholder={messages.AI_QUESTION_PLACEHOLDER}
          className="block min-h-[calc(var(--ds-space-3xl)*2)] w-full resize-y rounded-card border-control-border bg-background p-ds-lg text-body text-foreground [border-width:var(--ds-border-width)] placeholder:text-caption placeholder:text-muted-foreground focus-visible:outline-solid focus-visible:outline-(length:--ds-focus-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--ds-focus-offset) disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground"
        />
      </div>
      <p
        id={`${id}-feedback`}
        role="status"
        aria-atomic="true"
        className={feedback && !announceOnly ? `text-caption ${invalid ? "text-error" : "text-info"}` : "sr-only"}
      >
        {feedback}
      </p>
      <div className="flex flex-col gap-ds-lg sm:flex-row sm:items-center sm:justify-between sm:gap-ds-xl">
        <p id={`${id}-privacy`} className="min-w-0 text-caption text-muted-foreground sm:flex-1">
          {messages.AI_PRIVACY_MESSAGE}
        </p>
        <button
          type="submit"
          disabled={unavailable}
          className="ds-press inline-flex min-h-(--ds-target-min) w-full items-center justify-center gap-ds-sm rounded-card bg-primary px-ds-lg py-ds-sm text-body font-medium text-primary-foreground pointer-fine:enabled:hover:bg-primary-hover enabled:active:bg-primary-active disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground sm:w-auto sm:min-w-[calc(var(--ds-space-4xl)*3-var(--ds-space-sm))]"
        >
          {messages.AI_SEND_QUESTION}
          <AssistantIcon name="send" />
        </button>
      </div>
    </form>
  );
}
