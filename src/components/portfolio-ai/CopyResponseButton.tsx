"use client";

import { useRef, useState } from "react";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";
import { Tooltip } from "@/components/Tooltip";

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
      : status === "copying" ? messages.AI_COPY_PENDING : "";
  const label = status === "copying" ? messages.AI_COPY_PENDING : status === "success" ? messages.AI_COPY_SUCCESS_TITLE : messages.AI_COPY_RESPONSE;

  return (
    <>
      <Tooltip content={status === "error" ? feedback : label}>
        <button
        type="button"
        onClick={copyResponse}
        aria-disabled={status === "copying"}
        aria-busy={status === "copying"}
        aria-label={label}
        data-copy-state={status}
        className={`ds-press inline-flex size-(--ds-target-min) shrink-0 items-center justify-center rounded-card border-control-border bg-surface [border-width:var(--ds-border-width)] pointer-fine:hover:bg-muted aria-disabled:cursor-wait ${status === "success" ? "text-success" : status === "error" ? "text-error" : "text-primary"}`}
      >
          <span aria-hidden="true" className="relative inline-grid size-ds-xl">
            {(["idle", "copying", "success", "error"] as const).map((state) => (
              <span key={state} data-visible={status === state} className={`ds-copy-icon absolute inset-0 ${state === "copying" ? "ds-copy-processing" : ""}`}>
                <AssistantIcon name={state === "success" ? "check" : state === "error" ? "error" : state === "copying" ? "loading" : "copy"} />
              </span>
            ))}
          </span>
        </button>
      </Tooltip>
      <p
        role="status"
        aria-atomic="true"
        className="sr-only"
      >
        {feedback}
      </p>
    </>
  );
}
