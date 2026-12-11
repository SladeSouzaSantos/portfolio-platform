"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { CareerMotionEffectsProps } from "./CareerMotionEffects";

// A falha no carregamento visual não bloqueia o conteúdo ou os controles.
const MotionEffects = dynamic<CareerMotionEffectsProps>(() => import("./CareerMotionEffects")
  .then((module) => module.CareerMotionEffects)
  .catch(() => function UnavailableMotion() { return null; }), { ssr: false });

interface CareerMotionProps {
  children: ReactNode;
  kind: "workspace" | "conversation";
  className?: string;
}

export function CareerMotion({ children, kind, className }: CareerMotionProps) {
  const container = useRef<HTMLDivElement>(null);
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const startedAt = useRef(0);
  const interacted = useRef(false);
  const completed = useRef(false);
  const attachContainer = useCallback((node: HTMLDivElement | null) => {
    container.current = node;
    if (node && !startedAt.current) startedAt.current = performance.now();
    setElement(node);
  }, []);

  useLayoutEffect(() => {
    if (kind === "conversation" && document.activeElement?.closest("form")) {
      const question = container.current?.querySelector<HTMLElement>("[data-conversation-focus]");
      if (question) {
        question.focus({ preventScroll: true });
        const bounds = question.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) question.scrollIntoView({ block: "start", behavior: "auto" });
      }
    }
  }, [kind]);

  return (
    <div
      ref={attachContainer}
      data-module={kind === "workspace" ? "portfolio-ai" : undefined}
      data-motion-scope={kind}
      data-motion-state="idle"
      onPointerDownCapture={() => { interacted.current = true; }}
      onKeyDownCapture={() => { interacted.current = true; }}
      onFocusCapture={(event) => {
        if (event.target.closest("button, a[href], input, textarea, select, summary")) interacted.current = true;
      }}
      className={className}
    >
      {children}
      {element && <MotionEffects container={element} kind={kind} startedAt={startedAt} interacted={interacted} completed={completed} />}
    </div>
  );
}
