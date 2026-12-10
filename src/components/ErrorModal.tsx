"use client";

import { useEffect, useId, useRef } from "react";
import messages from "@/utils/pt-BR.json";

interface ErrorModalProps {
  title: string;
  message: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ErrorModal({ title, message, isOpen, onClose }: ErrorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const messageId = `${id}-message`;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!isOpen || !dialog) {
      return;
    }

    const trigger = document.activeElement;

    // showModal mantém o foco no diálogo e torna o restante da página inerte.
    dialog.showModal();
    titleRef.current?.focus();

    return () => {
      dialog.close();

      // Também restaura o foco quando o componente é desmontado ainda aberto.
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus();
      }
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        // O pai controla isOpen, inclusive quando o fechamento é pedido por ESC.
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100%-var(--ds-space-xl))] max-w-[calc(100%-var(--ds-space-xl))] overflow-y-auto overscroll-contain rounded-overlay border-border bg-surface p-ds-xl font-sans text-body text-surface-foreground shadow-overlay [border-width:var(--ds-border-width)] [overflow-wrap:anywhere] backdrop:bg-background"
    >
      <h2
        ref={titleRef}
        id={titleId}
        tabIndex={-1}
        className="text-heading-md font-semibold text-error"
      >
        {title}
      </h2>
      <p id={messageId} className="mt-ds-lg whitespace-pre-wrap">
        {message}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-ds-xl min-h-(--ds-target-min) rounded-control bg-primary px-ds-lg py-ds-md text-body font-semibold text-primary-foreground transition-colors duration-(--ds-duration-fast) ease-standard hover:bg-primary-hover active:bg-primary-active"
      >
        {messages.PLATFORM_CLOSE}
      </button>
    </dialog>
  );
}
