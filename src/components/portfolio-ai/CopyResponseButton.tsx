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
  const label = status === "copying" ? messages.AI_COPY_PENDING : status === "success" ? messages.AI_COPY_SUCCESS_TITLE : messages.AI_COPY_RESPONSE;

  return (
    <>
      <button
        type="button"
        onClick={copyResponse}
        aria-disabled={status === "copying"}
        aria-busy={status === "copying"}
        title={label}
        className={`ds-press inline-flex min-h-(--ds-target-min) min-w-(--ds-target-min) items-center justify-center gap-ds-sm rounded-card border-control-border bg-surface px-ds-sm py-ds-sm text-caption [border-width:var(--ds-border-width)] pointer-fine:hover:bg-muted aria-disabled:cursor-wait sm:min-w-[calc(var(--ds-space-4xl)*3)] sm:px-ds-md ${status === "success" ? "text-success" : status === "error" ? "text-error" : "text-primary"}`}
      >
        <span key={status} className="ds-icon-enter"><AssistantIcon name={status === "success" ? "check" : status === "error" ? "error" : "copy"} /></span>
        <span className="sr-only sm:not-sr-only">{label}</span>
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
