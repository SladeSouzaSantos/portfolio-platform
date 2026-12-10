"use client";

import { useRef, useState } from "react";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";

interface CopyResponseButtonProps {
  text: string;
}

export function CopyResponseButton({ text }: CopyResponseButtonProps) {
  const [status, setStatus] = useState<"idle" | "copying" | "success" | "error">("idle");
  const copyingRef = useRef(false);

  async function copyResponse() {
    if (copyingRef.current) return;

    copyingRef.current = true;
    setStatus("copying");

    try {
      await navigator.clipboard.writeText(text);
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      copyingRef.current = false;
    }
  }

  const feedback = status === "success"
    ? `${messages.AI_COPY_SUCCESS_TITLE}. ${messages.AI_COPY_SUCCESS_MESSAGE}`
    : status === "error"
      ? `${messages.AI_COPY_ERROR_TITLE}. ${messages.AI_COPY_ERROR_MESSAGE}`
      : "";

  return (
    <>
      <button
        type="button"
        onClick={copyResponse}
        aria-disabled={status === "copying"}
        aria-busy={status === "copying"}
        className="inline-flex min-h-(--ds-target-min) items-center justify-center gap-ds-sm rounded-control border-control-border bg-surface px-ds-md py-ds-sm text-caption font-medium text-primary transition-colors duration-(--ds-duration-fast) ease-standard [border-width:var(--ds-border-width)] hover:bg-muted hover:text-primary-hover active:text-primary-active aria-disabled:cursor-wait"
      >
        <AssistantIcon name="copy" />
        {status === "copying" ? messages.AI_COPY_PENDING : messages.AI_COPY_RESPONSE}
      </button>
      <p
        role="status"
        aria-atomic="true"
        className={feedback ? `basis-full text-caption ${status === "error" ? "text-error" : "text-success"}` : "sr-only"}
      >
        {feedback}
      </p>
    </>
  );
}
