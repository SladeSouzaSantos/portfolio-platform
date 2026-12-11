"use client";

import type { RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";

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
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    root.addEventListener("pointerdown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("keydown", finishOnInteraction, { signal: controller.signal });
    root.addEventListener("focusin", finishOnInteraction, { signal: controller.signal });
    window.addEventListener("resize", finishOnInteraction, { signal: controller.signal });
    document.fonts.addEventListener("loadingdone", finishOnInteraction, { signal: controller.signal });

    media.add({ reduced: "(prefers-reduced-motion: reduce)", all: "all" }, (context) => {
      const style = getComputedStyle(root);
      const seconds = (token: string) => {
        const value = style.getPropertyValue(token).trim();
        return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
      };
      if (played || completed.current || interacted.current || getReducedMotion() || context.conditions?.reduced || (kind === "workspace" && performance.now() - startedAt.current > seconds("--ds-motion-surface-duration") * 1000)) {
        played = true;
        completed.current = true;
        root.dataset.motionState = "complete";
        return;
      }
      played = true;
      const number = (token: string) => Number.parseFloat(style.getPropertyValue(token));
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const duration = seconds(kind === "workspace" ? "--ds-motion-surface-duration" : "--ds-motion-message-duration");
      const distance = number(kind === "workspace" ? "--ds-motion-enter-distance" : "--ds-motion-message-distance") * rem;
      const stagger = seconds("--ds-motion-stagger");
      if (![duration, distance, stagger].every(Number.isFinite) || duration <= 0) return;

      const ease = CustomEase.create("portfolio-ai-entry", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
      const splits: { title: HTMLElement; split: SplitText }[] = [];
      // Somente títulos curtos explicitamente marcados. Parágrafos e listas permanecem íntegros.
      if (document.fonts.status === "loaded") root.querySelectorAll<HTMLElement>("[data-motion-title]").forEach((title) => {
        splits.push({ title, split: SplitText.create(title, { type: "words", aria: "auto" }) });
      });
      const restoreText = () => splits.forEach(({ split }) => split.revert());

      root.dataset.motionState = "running";
      const timeline = gsap.timeline({
        defaults: { ease, duration },
        onComplete: () => {
          restoreText();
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
        const blocks = root.querySelectorAll("[data-response-block]");
        timeline.from(blocks, { opacity: 0, stagger }, stagger);
        const bodyBlocks = root.querySelectorAll("[data-assistant-message] > div > [data-response-block]");
        timeline.from(bodyBlocks, { y: number("--ds-space-xs") * rem, stagger }, stagger);
      }
      splits.forEach(({ title, split }) => {
        const blocks = [...root.querySelectorAll("[data-response-block]")];
        const blockIndex = Math.max(0, blocks.indexOf(title.closest("[data-response-block]") as HTMLElement));
        timeline.from(split.words, { opacity: 0, y: number("--ds-space-xs") * rem, duration: seconds("--ds-motion-text-duration"), stagger }, stagger * (blockIndex + 1));
      });
      timeline.set(root.querySelectorAll(kind === "workspace" ? "[data-intro-block]" : "[data-user-message], [data-assistant-message], [data-response-block]"), {
        clearProps: "opacity,transform,translate,rotate,scale",
      });
      // Interagir conclui a apresentação imediatamente; nenhuma ação depende da timeline.
      finish = () => { timeline.progress(1); };
      return () => {
        finish = () => {};
        restoreText();
      };
    }, root);

    return () => {
      controller.abort();
      unsubscribe();
      media.revert();
    };
  }, { scope: container, dependencies: [kind, container], revertOnUpdate: true });

  return null;
}
