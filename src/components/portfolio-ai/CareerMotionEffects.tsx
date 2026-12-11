"use client";

import type { RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, CustomEase, SplitText);

export interface CareerMotionEffectsProps {
  container: HTMLDivElement;
  kind: "workspace" | "conversation";
  startedAt: RefObject<number>;
  interacted: RefObject<boolean>;
  completed: RefObject<boolean>;
}

export function CareerMotionEffects({ container, kind, startedAt, interacted, completed }: CareerMotionEffectsProps) {
  useGSAP(() => {
    const root = container;

    const media = gsap.matchMedia();
    const controller = new AbortController();
    let played = false;
    let finish = () => {};
    const finishOnInteraction = () => finish();
    root.addEventListener("pointerdown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("keydown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("focusin", finishOnInteraction, { signal: controller.signal });
    window.addEventListener("resize", finishOnInteraction, { signal: controller.signal });
    document.fonts.addEventListener("loadingdone", finishOnInteraction, { signal: controller.signal });

    media.add({ reduced: "(prefers-reduced-motion: reduce)", all: "all" }, (context) => {
      if (played || completed.current || context.conditions?.reduced || (kind === "workspace" && (interacted.current || performance.now() - startedAt.current > Number.parseFloat(getComputedStyle(root).getPropertyValue("--ds-motion-surface-duration"))))) {
        played = true;
        completed.current = true;
        root.dataset.motionState = "complete";
        return;
      }
      played = true;
      const style = getComputedStyle(root);
      const number = (token: string) => Number.parseFloat(style.getPropertyValue(token));
      const seconds = (token: string) => number(token) / 1000;
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const duration = seconds(kind === "workspace" ? "--ds-motion-surface-duration" : "--ds-motion-message-duration");
      const distance = number(kind === "workspace" ? "--ds-motion-enter-distance" : "--ds-motion-message-distance") * rem;
      const stagger = seconds("--ds-motion-stagger");
      if (![duration, distance, stagger].every(Number.isFinite) || duration <= 0) return;

      const ease = CustomEase.create("portfolio-ai-entry", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      let split: SplitText | undefined;
      const title = root.querySelector<HTMLElement>("[data-motion-title]");
      // Apenas um título curto e sem links. Conteúdo rico e dados de cópia nunca são fragmentados.
      if (title && document.fonts.status === "loaded") split = SplitText.create(title, { type: "words", aria: "auto" });

      root.dataset.motionState = "running";
      const timeline = gsap.timeline({
        defaults: { ease, duration },
        onComplete: () => {
          split?.revert();
          completed.current = true;
          root.dataset.motionState = "complete";
        },
      });
      if (kind === "workspace") {
        timeline.from(root.querySelectorAll("[data-intro-block]"), { opacity: 0, y: distance, stagger }, 0);
      } else {
        timeline.from(root.querySelector("[data-user-message]"), {
          opacity: 0, x: distance, y: distance, scale: number("--ds-motion-message-scale"), transformOrigin: "right top",
        }, 0);
        timeline.from(root.querySelector("[data-assistant-message]"), { opacity: 0, y: distance }, stagger);
        timeline.from(root.querySelectorAll("[data-response-block]"), { opacity: 0, stagger }, stagger);
      }
      if (split) timeline.from(split.words, { opacity: 0, y: distance, duration: seconds("--ds-motion-text-duration"), stagger }, stagger);
      timeline.set(root.querySelectorAll(kind === "workspace" ? "[data-intro-block]" : "[data-user-message], [data-assistant-message], [data-response-block]"), {
        clearProps: "opacity,transform,translate,rotate,scale",
      });
      // Interagir conclui a apresentação imediatamente; nenhuma ação depende da timeline.
      finish = () => { timeline.progress(1); };
      return () => {
        finish = () => {};
        split?.revert();
      };
    }, root);

    return () => {
      controller.abort();
      media.revert();
    };
  }, { scope: container, dependencies: [kind, container], revertOnUpdate: true });

  return null;
}
