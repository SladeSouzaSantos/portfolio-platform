"use client";

import { cloneElement, useId, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import "./tooltip.css";

interface TooltipProps {
  content: string;
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: "top" | "bottom";
  align?: "start" | "end";
  variant?: "default" | "informative";
  dismissOnClick?: boolean;
  focusOn?: "focus" | "focus-visible";
  disabled?: boolean;
}

export function Tooltip({ content, children, side = "bottom", align = "end", variant = "default", dismissOnClick = false, focusOn = "focus", disabled = false }: TooltipProps) {
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed && !disabled;
  const describedBy = [children.props["aria-describedby"], open ? id : undefined].filter(Boolean).join(" ") || undefined;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const tooltip = tooltipRef.current;
    if (!open || !root || !tooltip) return;
    const fit = () => {
      const trigger = root.getBoundingClientRect();
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const raw = getComputedStyle(root).getPropertyValue("--ds-space-sm").trim();
      const margin = Number.parseFloat(raw) * (raw.endsWith("rem") ? rem : 1);
      // Correção geométrica: mantém a superfície dentro do viewport, inclusive com texto ampliado.
      const left = align === "start" ? trigger.left : trigger.right - tooltip.offsetWidth;
      const fittedLeft = Math.max(margin, Math.min(left, innerWidth - margin - tooltip.offsetWidth));
      const shift = fittedLeft - left;
      tooltip.style.translate = `${shift}px 0`;
      const fitsAbove = trigger.top >= tooltip.offsetHeight + margin;
      const fitsBelow = trigger.bottom + tooltip.offsetHeight <= innerHeight - margin;
      const above = side === "top" ? fitsAbove || (!fitsBelow && trigger.top > innerHeight - trigger.bottom) : !fitsBelow && fitsAbove;
      tooltip.dataset.side = above ? "top" : "bottom";
      tooltip.style.transformOrigin = `${above ? "bottom" : "top"} ${align === "start" ? "left" : "right"}`;
      const arrowInset = margin * 2;
      tooltip.style.setProperty("--ds-tooltip-arrow-x", `${Math.max(arrowInset, Math.min(tooltip.offsetWidth - arrowInset, trigger.left + trigger.width / 2 - fittedLeft))}px`);
    };
    fit();
    const controller = new AbortController();
    window.addEventListener("resize", fit, { signal: controller.signal });
    // A superfície acompanha a âncora no scroll, sem renders React por frame.
    window.addEventListener("scroll", fit, { signal: controller.signal, passive: true, capture: true });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setDismissed(true);
    }, { signal: controller.signal });
    const observer = new ResizeObserver(fit);
    observer.observe(tooltip);
    observer.observe(root);
    return () => { controller.abort(); observer.disconnect(); };
  }, [open, content, align, side]);

  return (
    <span
      ref={rootRef}
      className="relative inline-flex shrink-0"
      data-tooltip-focus={focused}
      data-tooltip-open={open}
      data-tooltip-dismissed={dismissed || disabled}
      onPointerEnter={event => { if (disabled || (dismissOnClick && event.pointerType === "touch")) return; setHovered(true); setDismissed(false); }}
      onPointerLeave={() => setHovered(false)}
      onPointerDownCapture={() => { if (focusOn === "focus-visible") setFocused(false); }}
      onFocusCapture={event => {
        if (disabled || (focusOn === "focus-visible" && !event.target.matches(":focus-visible"))) return;
        setFocused(true); setDismissed(false);
      }}
      onClickCapture={() => { if (dismissOnClick) setDismissed(true); }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
          if (focusOn === "focus-visible" && focused) setDismissed(true);
        }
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
      {(open || variant === "informative") && (
        <span ref={tooltipRef} id={id} role="tooltip" aria-hidden={!open || undefined} data-variant={variant} data-side={side} className={`ds-tooltip absolute ${align === "start" ? "start-0" : "end-0"} top-full z-30 w-max max-w-[calc(100vw-var(--ds-space-2xl))] pt-ds-sm data-[side=top]:bottom-full data-[side=top]:top-auto data-[side=top]:pb-ds-sm data-[side=top]:pt-0`}>
          {variant === "informative" ? <span className="ds-tooltip-surface"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10v1" /></svg><span>{content}</span></span> : <span className="block rounded-card bg-primary px-ds-md py-ds-sm text-caption font-medium text-primary-foreground shadow-overlay">{content}</span>}
        </span>
      )}
    </span>
  );
}
