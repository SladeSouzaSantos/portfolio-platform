"use client";

import { useId, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import text from "@/utils/access.pt-BR.json";
import "./access.css";

gsap.registerPlugin(useGSAP, CustomEase);

export function AccessDialog({ title, description, additionalDescriptionId, onClose, children }: { title: string; description: string; additionalDescriptionId?: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null), id = useId();
  useGSAP(() => {
    const element = dialog.current;
    if (!element) return;
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const animate = !getReducedMotion() && !origin?.matches(":focus-visible");
    element.showModal();
    element.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    const style = getComputedStyle(element), duration = style.getPropertyValue("--ds-duration-slow").trim();
    const ease = CustomEase.create("access-dialog", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const tween = animate ? gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: parseFloat(duration) / (duration.endsWith("ms") ? 1000 : 1), ease, clearProps: "opacity" }) : undefined;
    const finish = () => { tween?.progress(1).pause(); };
    const abort = new AbortController();
    element.addEventListener("keydown", finish, { signal: abort.signal });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) finish(); });
    return () => {
      abort.abort(); unsubscribe();
      element.querySelectorAll<HTMLInputElement>("[data-secret-input]").forEach(input => { input.value = ""; });
      element.close();
      if (origin?.isConnected) origin.focus({ preventScroll: true });
    };
  }, { scope: dialog });
  return <dialog ref={dialog} className="ds-access-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description${additionalDescriptionId ? ` ${additionalDescriptionId}` : ""}`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ds-access-heading"><span className="ds-access-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)"><path d="M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4m-4 5v3" /></svg></span><button type="button" className="ds-access-button" onClick={onClose}>{text.close}</button></header>
    <div className="ds-access-intro"><p className="ds-access-eyebrow">{text.eyebrow}</p><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div>
    {children}
  </dialog>;
}
