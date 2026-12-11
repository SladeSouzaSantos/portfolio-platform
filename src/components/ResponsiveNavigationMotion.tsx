"use client";

import type { RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { menuIconPaths } from "./MenuIcon";
import type { NavigationMotionController } from "./ResponsiveNavigation";

gsap.registerPlugin(useGSAP, CustomEase);

interface ResponsiveNavigationMotionProps {
  root: HTMLDivElement;
  controllerRef: RefObject<NavigationMotionController | null>;
  openRef: RefObject<boolean>;
}

export function ResponsiveNavigationMotion({ root, controllerRef, openRef }: ResponsiveNavigationMotionProps) {
  useGSAP(() => {
    const panel = root.querySelector<HTMLElement>("[data-menu-panel]");
    const surface = root.querySelector<HTMLElement>("[data-menu-surface]");
    const button = root.querySelector<HTMLButtonElement>("button");
    const lines = [...root.querySelectorAll<SVGPathElement>("[data-menu-line]")];
    const items = root.querySelectorAll("[data-menu-panel] li");
    if (!panel || !surface || !button) return;

    const media = gsap.matchMedia();
    media.add({ reduced: "(prefers-reduced-motion: reduce)", all: "all" }, (context, contextSafe) => {
      if (!contextSafe) return;
      let timeline: gsap.core.Timeline | undefined;
      let geometry = "";
      const style = getComputedStyle(root);
      const seconds = (token: string) => {
        const value = style.getPropertyValue(token).trim();
        return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
      };
      const openDuration = seconds("--ds-duration-slow");
      const closeDuration = seconds("--ds-duration-normal");
      const itemDuration = seconds("--ds-duration-fast");
      const reduced = context.conditions?.reduced || openDuration <= 0;
      const ease = CustomEase.create("platform-navigation", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));

      const settle = (open: boolean) => {
        panel.style.visibility = open ? "visible" : "hidden";
        root.dataset.menuState = open ? "open" : "closed";
      };
      const snap = contextSafe(() => {
        timeline?.pause().progress(openRef.current ? 1 : 0, true);
        if (!timeline) {
          surface.style.removeProperty("transform");
          surface.style.removeProperty("opacity");
          items.forEach((item) => {
            if (item instanceof HTMLElement) {
              item.style.removeProperty("transform");
              item.style.removeProperty("opacity");
            }
          });
        }
        lines.forEach((line, index) => line.setAttribute("d", menuIconPaths[openRef.current ? "open" : "closed"][index]));
        settle(openRef.current);
      });
      const animate = contextSafe((open: boolean, immediate = false) => {
        // A escala transitória de pressão não deve recriar a timeline em cada clique.
        const panelBox = { width: panel.offsetWidth, height: panel.offsetHeight, top: panel.offsetTop };
        const buttonBox = { width: button.offsetWidth, height: button.offsetHeight, top: button.offsetTop };
        const nextGeometry = `${panelBox.width}:${panelBox.height}:${buttonBox.width}:${buttonBox.top - panelBox.top}`;
        if (reduced || immediate || !panelBox.width || !panelBox.height) { snap(); return; }
        if (!timeline || geometry !== nextGeometry) {
          timeline?.kill();
          geometry = nextGeometry;
          const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
          const distance = Number.parseFloat(style.getPropertyValue("--ds-space-sm")) * rem;
          const stagger = Math.min(seconds("--ds-motion-stagger"), Math.max(0, openDuration - itemDuration) / Math.max(1, items.length - 1));
          timeline = gsap.timeline({ paused: true, onComplete: () => settle(true), onReverseComplete: () => settle(false) });
          // Somente a superfície se transforma; o texto mantém sua escala de leitura.
          timeline.fromTo(surface, {
            scaleX: buttonBox.width / panelBox.width, scaleY: buttonBox.height / panelBox.height,
            y: buttonBox.top - panelBox.top, transformOrigin: "left top",
          }, { scaleX: 1, scaleY: 1, y: 0, duration: openDuration, ease }, 0);
          timeline.fromTo(items, { opacity: 0, y: distance }, { opacity: 1, y: 0, duration: itemDuration, stagger, ease }, 0);
          lines.forEach((line, index) => {
            timeline?.fromTo(line, { attr: { d: menuIconPaths.closed[index] } }, { attr: { d: menuIconPaths.open[index] }, duration: openDuration, ease }, 0);
          });
          if (!open) timeline.progress(1, true);
        }
        panel.style.visibility = "visible";
        root.dataset.menuState = open ? "opening" : "closing";
        timeline.timeScale(open ? 1 : openDuration / closeDuration);
        if (open) timeline.play();
        else if (timeline.progress() === 0) settle(false);
        else timeline.reverse();
      });
      const controller: NavigationMotionController = {
        setOpen: (open, immediate) => animate(open, immediate),
        finish: () => snap(),
      };
      controllerRef.current = controller;
      root.dataset.menuMotion = "ready";
      snap();

      return () => {
        if (controllerRef.current === controller) controllerRef.current = null;
        delete root.dataset.menuMotion;
      };
    });

    return () => media.revert();
  }, { scope: root, dependencies: [root, controllerRef, openRef], revertOnUpdate: true });

  return null;
}
