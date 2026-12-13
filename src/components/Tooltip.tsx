"use client";

import { cloneElement, useId, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { copyOverlayScope, overlayHost } from "@/lib/overlay-layer";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import "./tooltip.css";

gsap.registerPlugin(useGSAP, CustomEase);
type Side = "top" | "right" | "bottom" | "left";
interface TooltipProps {
  content: string;
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: Side;
  align?: "start" | "center" | "end";
  disabled?: boolean;
  media?: string;
  className?: string;
}
const opposite: Record<Side, Side> = { top: "bottom", bottom: "top", right: "left", left: "right" };
const contains = (element: HTMLElement | null, target: EventTarget | null) => target instanceof Node && !!element?.contains(target);

export function Tooltip({ content, children, side = "top", align = "center", disabled = false, media, className = "" }: TooltipProps) {
  const id = useId(), anchor = useRef<HTMLSpanElement>(null), popup = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null), [open, setOpen] = useState(false);
  const intent = useRef({ trigger: false, surface: false, keyboard: false, dismissed: false });
  const controller = useRef<{ show: () => void; hide: (immediate: boolean) => void; fit: () => void } | null>(null);
  const latest = useRef({ disabled, media, side, align, open });
  useLayoutEffect(() => { latest.current = { disabled, media, side, align, open }; });

  function unavailable() {
    const element = anchor.current;
    if (!element?.isConnected || latest.current.disabled || element.closest("[inert], [hidden], dialog:not([open])")) return true;
    if (latest.current.media && !matchMedia(latest.current.media).matches) return true;
    if (document.getAnimations().some(animation => animation.playState !== "finished" && animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"))) return true;
    const modals = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]")).filter(dialog => !CSS.supports("selector(:modal)") || dialog.matches(":modal"));
    const focusedModal = document.activeElement?.closest<HTMLDialogElement>("dialog[open]");
    const modal = focusedModal && modals.includes(focusedModal) ? focusedModal : modals.at(-1);
    return !!modal && !modal.contains(element);
  }
  function show() {
    if (unavailable() || intent.current.dismissed) return;
    // Prévias anteriores são dispensadas sem sobrepor duas superfícies.
    document.dispatchEvent(new CustomEvent("portfolio-tooltip-open", { detail: id }));
    setHost(overlayHost(anchor.current!)); setOpen(true);
    controller.current?.show();
  }
  function hide(immediate = false, latch = false) {
    if (latch) intent.current.dismissed = true;
    setOpen(false); controller.current?.hide(immediate);
  }
  function dismiss() { hide(true, true); }

  useGSAP((_, contextSafe) => {
    const popupNode = popup.current, anchorNode = anchor.current, surfaceNode = popupNode?.querySelector<HTMLElement>(".ds-tooltip-surface");
    if (!host || !popupNode || !anchorNode || !surfaceNode || !contextSafe) return;
    const element = popupNode, source = anchorNode, surface = surfaceNode;
    let tween: gsap.core.Tween | undefined, closing = false, disposed = false, frame = 0;
    const refresh = () => copyOverlayScope(source, element);
    refresh();
    const style = () => getComputedStyle(element);
    const measure = (name: string) => { const raw = style().getPropertyValue(name).trim(); return parseFloat(raw) * (raw.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1); };
    const duration = () => { const raw = style().getPropertyValue("--ds-duration-fast").trim(); return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1); };
    const ease = CustomEase.create("platform-tooltip", style().getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const native = typeof element.showPopover === "function";
    if (native) element.showPopover();
    else element.removeAttribute("popover");
    let last = source.getBoundingClientRect();
    function fit() {
      const rect = source.getBoundingClientRect(), viewport = visualViewport;
      const margin = measure("--ds-space-sm"), gap = margin;
      const left = (viewport?.offsetLeft ?? 0) + margin, top = (viewport?.offsetTop ?? 0) + margin;
      const right = left + (viewport?.width ?? innerWidth) - margin * 2, bottom = top + (viewport?.height ?? innerHeight) - margin * 2;
      if (unavailable() || !rect.width || !rect.height || rect.bottom < top || rect.top > bottom || rect.right < left || rect.left > right) { dismiss(); return; }
      element.style.maxWidth = `${right - left}px`; element.style.maxHeight = `${bottom - top}px`;
      surface!.style.maxWidth = `${right - left - gap}px`;
      const width = surface!.offsetWidth, height = surface!.offsetHeight;
      const room: Record<Side, number> = { top: rect.top - top, bottom: bottom - rect.bottom, left: rect.left - left, right: right - rect.right };
      const needed = (candidate: Side) => (candidate === "top" || candidate === "bottom" ? height : width) + gap;
      const preferred = latest.current.side;
      const candidates = [preferred, opposite[preferred], ...(["top", "bottom", "right", "left"] as Side[]).filter(value => value !== preferred && value !== opposite[preferred])];
      const chosen = candidates.find(value => room[value] >= needed(value)) ?? candidates.sort((a, b) => room[b] - needed(b) - (room[a] - needed(a)))[0];
      element.dataset.side = chosen;
      const vertical = chosen === "top" || chosen === "bottom";
      element.style.padding = "0";
      element.style.setProperty(`padding-${chosen === "top" ? "bottom" : chosen === "bottom" ? "top" : chosen === "right" ? "left" : "right"}`, `${gap}px`);
      const boxWidth = width + (vertical ? 0 : gap), boxHeight = height + (vertical ? gap : 0);
      const alignment = latest.current.align;
      let x = vertical ? (alignment === "start" ? rect.left : alignment === "end" ? rect.right - boxWidth : rect.left + (rect.width - boxWidth) / 2) : chosen === "right" ? rect.right : rect.left - boxWidth;
      let y = vertical ? chosen === "top" ? rect.top - boxHeight : rect.bottom : alignment === "start" ? rect.top : alignment === "end" ? rect.bottom - boxHeight : rect.top + (rect.height - boxHeight) / 2;
      x = Math.max(left, Math.min(x, right - boxWidth)); y = Math.max(top, Math.min(y, bottom - boxHeight));
      element.style.left = `${x}px`; element.style.top = `${y}px`;
      element.style.setProperty("--ds-tooltip-arrow-x", `${Math.max(gap * 2, Math.min(width - gap * 2, rect.left + rect.width / 2 - x))}px`);
      element.style.setProperty("--ds-tooltip-arrow-y", `${Math.max(gap * 2, Math.min(height - gap * 2, rect.top + rect.height / 2 - y))}px`);
      element.style.visibility = "visible"; last = rect;
    }
    const finish = () => {
      if (disposed) return;
      if (native && element.matches(":popover-open")) element.hidePopover();
      setHost(null);
    };
    const close = contextSafe((immediate: boolean) => {
      if (closing && !immediate) return;
      closing = true; setOpen(false); tween?.kill(); element.dataset.open = "false";
      if (immediate || intent.current.keyboard || getReducedMotion()) { finish(); return; }
      tween = gsap.to(surface, { opacity: 0, y: measure("--ds-space-xs"), duration: duration(), ease, onComplete: finish });
    });
    const reopen = contextSafe(() => {
      if (!closing || disposed || !element.isConnected || unavailable()) return;
      closing = false; tween?.kill();
      if (native && !element.matches(":popover-open")) element.showPopover();
      fit(); element.dataset.open = "true";
      tween = gsap.to(surface, { opacity: 1, y: 0, duration: getReducedMotion() || intent.current.keyboard ? 0 : duration(), ease });
      cancelAnimationFrame(frame); frame = requestAnimationFrame(track);
    });
    controller.current = { show: reopen, hide: close, fit };
    fit();
    const detach = () => {
      disposed = true; tween?.kill(); cancelAnimationFrame(frame);
      if (native && element.matches(":popover-open")) element.hidePopover();
      controller.current = null;
    };
    if (closing || !latest.current.open || unavailable()) { close(true); return detach; }
    element.dataset.open = "true";
    if (intent.current.keyboard || getReducedMotion()) gsap.set(surface, { opacity: 1, y: 0 });
    else tween = gsap.fromTo(surface, { opacity: 0, y: measure("--ds-space-xs") }, { opacity: 1, y: 0, duration: duration(), ease });
    const abort = new AbortController();
    const viewportChanged = () => { if (!closing) fit(); };
    window.addEventListener("scroll", viewportChanged, { signal: abort.signal, capture: true, passive: true });
    window.addEventListener("resize", viewportChanged, { signal: abort.signal });
    visualViewport?.addEventListener("resize", viewportChanged, { signal: abort.signal });
    visualViewport?.addEventListener("scroll", viewportChanged, { signal: abort.signal });
    document.addEventListener("pointerdown", dismiss, { signal: abort.signal, capture: true });
    document.addEventListener("click", dismiss, { signal: abort.signal, capture: true });
    document.addEventListener("keydown", event => { if (event.key === "Escape" && latest.current.open) { event.preventDefault(); event.stopPropagation(); dismiss(); } }, { signal: abort.signal, capture: true });
    document.addEventListener("portfolio-tooltip-open", event => { if ((event as CustomEvent<string>).detail !== id) dismiss(); }, { signal: abort.signal });
    const layout = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.contains(source) && (event.type === "animationstart" || /^(grid|width|height|padding|transform|translate|left|top|inset)/.test((event as TransitionEvent).propertyName))) dismiss();
    };
    document.addEventListener("transitionrun", layout, { signal: abort.signal, capture: true });
    document.addEventListener("animationstart", layout, { signal: abort.signal, capture: true });
    const theme = new MutationObserver(() => { if (!closing) { refresh(); if (unavailable()) dismiss(); else fit(); } });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-reduced-motion", "class", "style"] });
    const availability = new MutationObserver(() => { if (unavailable()) dismiss(); });
    availability.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "inert", "hidden"] });
    const resize = new ResizeObserver(viewportChanged); resize.observe(source); resize.observe(surface);
    if (latest.current.media) matchMedia(latest.current.media).addEventListener("change", event => { if (!event.matches) dismiss(); }, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { refresh(); if (getReducedMotion()) tween?.progress(1).pause(); });
    // Detecta transformações GSAP/layout shifts; scroll e resize atualizam a referência antes do frame.
    function track() {
      if (disposed || closing) return;
      const rect = source.getBoundingClientRect();
      if (Math.abs(rect.x - last.x) > 0.5 || Math.abs(rect.y - last.y) > 0.5 || Math.abs(rect.width - last.width) > 0.5 || Math.abs(rect.height - last.height) > 0.5) { dismiss(); return; }
      frame = requestAnimationFrame(track);
    }
    frame = requestAnimationFrame(track);
    return () => {
      abort.abort(); theme.disconnect(); availability.disconnect(); resize.disconnect(); unsubscribe(); detach();
    };
  }, { scope: popup, dependencies: [host], revertOnUpdate: true });

  useLayoutEffect(() => { controller.current?.fit(); }, [content, side, align]);
  useLayoutEffect(() => { if (open) controller.current?.show(); }, [open]);
  useLayoutEffect(() => { if (disabled) controller.current?.hide(true); }, [disabled]);
  const describedBy = [children.props["aria-describedby"], open ? id : undefined].filter(Boolean).join(" ") || undefined;
  return <span ref={anchor} className={`ds-tooltip-trigger inline-flex shrink-0 max-w-full align-middle ${className}`}
    onPointerEnter={event => { if (!event.currentTarget.contains(event.target as Node) || event.pointerType === "touch") return; intent.current.trigger = true; intent.current.dismissed = false; show(); }}
    onPointerLeave={event => { if (!event.currentTarget.contains(event.target as Node)) return; intent.current.trigger = false; if (contains(popup.current, event.relatedTarget)) return; if (!intent.current.keyboard) hide(); }}
    onPointerDownCapture={() => { intent.current.keyboard = false; }} onClickCapture={dismiss}
    onFocusCapture={event => { if (!event.currentTarget.contains(event.target) || !event.target.matches(":focus-visible")) return; intent.current.keyboard = true; intent.current.dismissed = false; show(); }}
    onBlurCapture={event => { if (!contains(event.currentTarget, event.relatedTarget)) { intent.current.keyboard = false; dismiss(); } }}>
    {cloneElement(children, { "aria-describedby": describedBy })}
    {host && createPortal(<div ref={popup} id={id} role="tooltip" popover="manual" aria-hidden={!open || undefined} className="ds-tooltip" data-open={open}
      onPointerEnter={() => { intent.current.surface = true; intent.current.trigger = false; }}
      onPointerLeave={event => { intent.current.surface = false; if (contains(anchor.current, event.relatedTarget)) { intent.current.trigger = true; return; } if (!intent.current.keyboard) hide(); }}
      onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
      <div className="ds-tooltip-surface"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10v1" /></svg><span>{content}</span></div>
    </div>, host)}
  </span>;
}
