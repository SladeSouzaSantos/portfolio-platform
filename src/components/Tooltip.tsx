"use client";

import { cloneElement, useId, useLayoutEffect, useRef, useState, type ReactElement } from "react";

interface TooltipProps {
  content: string;
  children: ReactElement<{ "aria-describedby"?: string }>;
}

export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed;
  const describedBy = [children.props["aria-describedby"], open ? id : undefined].filter(Boolean).join(" ") || undefined;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const tooltip = tooltipRef.current;
    if (!open || !root || !tooltip) return;
    const fit = () => {
      const trigger = root.getBoundingClientRect();
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const margin = Number.parseFloat(getComputedStyle(root).getPropertyValue("--ds-space-sm")) * rem;
      // Correção geométrica: mantém a superfície dentro do viewport, inclusive com texto ampliado.
      const left = trigger.right - tooltip.offsetWidth;
      const shift = Math.max(margin - left, Math.min(0, innerWidth - margin - trigger.right));
      tooltip.style.translate = `${shift}px 0`;
      const above = trigger.bottom + tooltip.offsetHeight > innerHeight - margin && trigger.top >= tooltip.offsetHeight + margin;
      tooltip.dataset.side = above ? "top" : "bottom";
      tooltip.style.transformOrigin = above ? "bottom right" : "top right";
    };
    fit();
    const controller = new AbortController();
    window.addEventListener("resize", fit, { signal: controller.signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setDismissed(true);
    }, { signal: controller.signal });
    const observer = new ResizeObserver(fit);
    observer.observe(tooltip);
    return () => { controller.abort(); observer.disconnect(); };
  }, [open, content]);

  return (
    <span
      ref={rootRef}
      className="relative inline-flex shrink-0"
      data-tooltip-focus={focused}
      onPointerEnter={() => { setHovered(true); setDismissed(false); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => { setFocused(true); setDismissed(false); }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDownCapture={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setDismissed(true);
        }
      }}
    >
      {cloneElement(children, { "aria-describedby": describedBy })}
      {open && (
        <span ref={tooltipRef} id={id} role="tooltip" className="ds-tooltip absolute end-0 top-full z-30 w-max max-w-[calc(100vw-var(--ds-space-2xl))] pt-ds-sm data-[side=top]:bottom-full data-[side=top]:top-auto data-[side=top]:pb-ds-sm data-[side=top]:pt-0">
          <span className="block rounded-card bg-primary px-ds-md py-ds-sm text-caption font-medium text-primary-foreground shadow-overlay">{content}</span>
        </span>
      )}
    </span>
  );
}
