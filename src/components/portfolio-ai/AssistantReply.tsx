"use client";

import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import type { CareerResponse } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { AssistantBubble } from "./AssistantBubble";
import { AssistantMessage } from "./AssistantMessage";
import { AssistantProcessing } from "./AssistantProcessing";

gsap.registerPlugin(useGSAP, CustomEase);

export type AssistantReplyProps = {
  processingState?: "waiting" | "delayed";
} & ({ status: "processing"; response?: never } | { status: "success"; response: CareerResponse });

// Preparado para estados fornecidos pelo consumidor; não controla solicitações ou tempos de espera.
export function AssistantReply(props: AssistantReplyProps) {
  const { status, processingState = "waiting" } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const previousHeight = useRef<number | null>(null);
  const key = `${status}:${processingState}:${status === "success" ? props.response.id : ""}`;
  const previousKey = useRef(key);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const bubble = root?.querySelector<HTMLElement>("[data-assistant-bubble]");
    if (!root || !bubble) return;
    const observer = new ResizeObserver(() => {
      if (root.dataset.replyMotion !== "running") previousHeight.current = bubble.getBoundingClientRect().height;
    });
    observer.observe(bubble);
    return () => observer.disconnect();
  }, []);

  // Captura a altura visual antes de useGSAP reverter uma transição interrompida.
  useLayoutEffect(() => () => {
    if (rootRef.current?.dataset.replyMotion === "running") {
      previousHeight.current = rootRef.current.querySelector<HTMLElement>("[data-assistant-bubble]")?.getBoundingClientRect().height ?? previousHeight.current;
    }
  }, [key]);

  useGSAP(() => {
    const root = rootRef.current;
    const bubble = root?.querySelector<HTMLElement>("[data-assistant-bubble]");
    const waiting = root?.querySelector<HTMLElement>("[data-reply-waiting]");
    const response = root?.querySelector<HTMLElement>("[data-reply-response]");
    if (!root || !bubble || !waiting || !response) return;
    const changed = previousKey.current !== key;
    previousKey.current = key;
    let finish = () => {};
    const controller = new AbortController();
    const finishOnInteraction = () => finish();
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    root.addEventListener("pointerdown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("keydown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("focusin", finishOnInteraction, { signal: controller.signal });
    window.addEventListener("resize", finishOnInteraction, { signal: controller.signal });

    let played = false;
    const media = gsap.matchMedia();
    media.add({ reduced: "(prefers-reduced-motion: reduce)", all: "all" }, (context) => {
      const nextHeight = bubble.getBoundingClientRect().height;
      const oldHeight = previousHeight.current ?? nextHeight;
      const style = getComputedStyle(root);
      const seconds = (token: string) => {
        const value = style.getPropertyValue(token).trim();
        return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
      };
      const complete = () => {
        root.dataset.replyMotion = "complete";
        previousHeight.current = bubble.getBoundingClientRect().height;
      };
      if (played || !changed || getReducedMotion() || context.conditions?.reduced || seconds("--ds-motion-surface-duration") <= 0) { played = true; complete(); return; }
      played = true;
      root.dataset.replyMotion = "running";
      const ease = CustomEase.create("assistant-reply", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const incoming = status === "success" ? response : waiting;
      const timeline = gsap.timeline({ onComplete: complete });
      timeline.fromTo(bubble, { height: oldHeight, overflow: "hidden" }, { height: nextHeight, duration: seconds("--ds-motion-surface-duration"), ease }, 0);
      if (status === "success") timeline.fromTo(waiting, { autoAlpha: 1 }, { autoAlpha: 0, duration: seconds("--ds-duration-fast"), ease }, 0);
      timeline.fromTo(incoming, { opacity: 0, y: Number.parseFloat(style.getPropertyValue("--ds-space-xs")) * rem }, { opacity: 1, y: 0, duration: seconds("--ds-motion-message-duration"), ease }, seconds("--ds-motion-stagger"));
      timeline.set(bubble, { clearProps: "height,overflow" });
      timeline.set([waiting, response], { clearProps: "opacity,visibility,transform" });
      finish = () => { timeline.progress(1).pause(); };
      return () => { finish = () => {}; };
    });

    return () => { controller.abort(); unsubscribe(); media.revert(); };
  }, { scope: rootRef, dependencies: [key, status], revertOnUpdate: true });

  const processingTitle = processingState === "delayed" ? messages.AI_PROCESSING_DELAYED_TITLE : messages.AI_PROCESSING_TITLE;
  return (
    <div ref={rootRef} data-assistant-reply data-state={status} className="min-w-0">
      <AssistantBubble aria-label={messages.AI_NAME} aria-busy={status === "processing"}>
        <div className="relative">
          <div data-reply-waiting aria-hidden={status !== "processing"} inert={status !== "processing"} className={status === "processing" ? "relative" : "invisible pointer-events-none absolute inset-0"}>
            <AssistantProcessing embedded announce={false} active={status === "processing"} state={processingState} />
          </div>
          <div data-reply-response hidden={status !== "success"}>
            {status === "success" && <AssistantMessage embedded response={props.response} />}
          </div>
        </div>
      </AssistantBubble>
      <p role="status" aria-atomic="true" className="sr-only">{status === "success" ? messages.AI_RESPONSE_SUCCESS_TITLE : processingTitle}</p>
    </div>
  );
}
