"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import text from "@/utils/access.pt-BR.json";
import "./access.css";

gsap.registerPlugin(useGSAP, CustomEase);

type Dismiss = (immediate?: boolean) => void;

export function AccessDialog({ title, description, additionalDescriptionId, variant, isClosing = false, onExited, onClose, children }: { title: string; description: string; additionalDescriptionId?: string; variant?: "login"; isClosing?: boolean; onExited?: () => void; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null), id = useId();
  const dismiss = useRef<Dismiss | null>(null), latest = useRef({ onClose, onExited });
  useLayoutEffect(() => { latest.current = { onClose, onExited }; });
  useGSAP((_, contextSafe) => {
    const element = dialog.current;
    if (!element || !contextSafe) return;
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const animate = !getReducedMotion() && !origin?.matches(":focus-visible");
    element.dataset.dialogState = "open";
    element.showModal();
    element.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    const style = getComputedStyle(element);
    const seconds = (name: string) => { const raw = style.getPropertyValue(name).trim(); return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1); };
    const distance = (name: string) => { const raw = style.getPropertyValue(name).trim(); return parseFloat(raw) * (raw.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1); };
    const ease = CustomEase.create("access-dialog", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    let tween = animate ? gsap.fromTo(element, { opacity: 0, ...(variant === "login" ? { y: distance("--ds-space-sm") } : {}) }, { opacity: 1, ...(variant === "login" ? { y: 0 } : {}), duration: seconds("--ds-duration-slow"), ease, clearProps: "opacity,transform" }) : undefined;
    let closing = false, completion: (() => void) | undefined;
    const finish = () => { tween?.progress(1).pause(); };
    dismiss.current = contextSafe((immediate = false) => {
      if (closing) return;
      closing = true; completion = () => (latest.current.onExited ?? latest.current.onClose)();
      // Não reter a senha durante a animação de saída, mesmo se estiver visível.
      element.querySelectorAll<HTMLInputElement>("[data-secret-input]").forEach(input => { input.value = ""; });
      tween?.kill();
      if (immediate || variant !== "login" || getReducedMotion() || document.activeElement?.matches(":focus-visible") || document.hidden) { completion(); return; }
      element.dataset.dialogState = "closing";
      tween = gsap.to(element, { opacity: 0, y: distance("--ds-space-xs"), duration: seconds("--ds-duration-fast"), ease, onComplete: () => completion?.() });
    });
    const abort = new AbortController();
    element.addEventListener("keydown", finish, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    return () => {
      abort.abort(); unsubscribe(); tween?.kill(); dismiss.current = null; completion = undefined;
      element.querySelectorAll<HTMLInputElement>("[data-secret-input]").forEach(input => { input.value = ""; });
      element.close();
      if (origin?.isConnected) origin.focus({ preventScroll: true });
    };
  }, { scope: dialog });
  useLayoutEffect(() => { if (isClosing) dismiss.current?.(); }, [isClosing]);
  const requestDismiss: Dismiss = immediate => dismiss.current?.(immediate);
  return <dialog ref={dialog} className="ds-access-dialog" data-appearance={variant} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description${additionalDescriptionId ? ` ${additionalDescriptionId}` : ""}`} onCancel={event => { event.preventDefault(); requestDismiss(true); }}>
    <header className="ds-access-heading"><span className="ds-access-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)"><path d="M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4m-4 5v3" /></svg></span><button type="button" className={`ds-access-button${variant === "login" ? " ds-access-icon-button" : ""}`} aria-label={variant === "login" ? `${text.close}: ${title}` : undefined} onClick={() => variant === "login" ? onClose() : requestDismiss()}>{variant === "login" ? <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round"><path d="m6 6 12 12M6 18 18 6" /></svg> : text.close}</button></header>
    <div className="ds-access-intro"><p className="ds-access-eyebrow">{text.eyebrow}</p><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div>
    {children}
  </dialog>;
}
