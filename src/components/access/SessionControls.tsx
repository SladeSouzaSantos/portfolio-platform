"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import type { SessionPresentation, SessionPresentationActions } from "@/lib/access-presentation";
import text from "@/utils/access.pt-BR.json";
import "./access.css";

gsap.registerPlugin(useGSAP, CustomEase);

export function SessionControls({ session, animatedLogin = false, onLogin, onLogout, onAccessDenied, onSessionExpired }: { session: SessionPresentation; animatedLogin?: boolean } & SessionPresentationActions) {
  const details = useRef<HTMLDetailsElement>(null), summary = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null), activate = useRef<((keyboard: boolean) => void) | null>(null);
  useGSAP((_, contextSafe) => {
    const button = root.current?.querySelector<HTMLButtonElement>("[data-session-login]"), arrow = button?.querySelector<SVGGElement>("[data-login-arrow]");
    if (!animatedLogin || !button || !arrow || !contextSafe) return;
    const style = getComputedStyle(button), distance = style.getPropertyValue("--ds-space-sm").trim();
    const travel = parseFloat(distance) * (distance.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);
    const seconds = (name: string) => { const raw = style.getPropertyValue(name).trim(); return parseFloat(raw) / (raw.endsWith("ms") ? 1000 : 1); };
    const ease = CustomEase.create("studio-login", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    let timeline: gsap.core.Timeline | undefined;
    activate.current = contextSafe((keyboard: boolean) => {
      timeline?.kill(); gsap.set(arrow, { clearProps: "transform,opacity" });
      if (keyboard || getReducedMotion()) return;
      timeline = gsap.timeline()
        .to(arrow, { x: travel, opacity: 0, duration: seconds("--ds-duration-fast"), ease })
        .set(arrow, { x: -travel })
        .to(arrow, { x: 0, opacity: 1, duration: seconds("--ds-duration-normal"), ease, clearProps: "transform,opacity" });
    });
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) timeline?.progress(1).pause(); });
    return () => { timeline?.kill(); unsubscribe(); activate.current = null; };
  }, { scope: root, dependencies: [animatedLogin, session.kind], revertOnUpdate: true });
  useEffect(() => {
    const abort = new AbortController();
    document.addEventListener("pointerdown", event => { if (details.current && !details.current.contains(event.target as Node)) details.current.open = false; }, { signal: abort.signal });
    return () => abort.abort();
  }, []);
  if (session.kind === "visitor") return <div ref={root} className="ds-session-controls"><span className="ds-session-scope">{text.visitor}</span><button type="button" data-session-focus data-session-login={animatedLogin || undefined} aria-haspopup="dialog" className={`ds-access-button ds-access-primary${animatedLogin ? " ds-session-login" : ""}`} onClick={event => { activate.current?.(event.detail === 0); onLogin(); }}><span>{text.login}</span>{animatedLogin && <span className="ds-login-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" /><g data-login-arrow><path d="M3 12h12m-4-4 4 4-4 4" /></g></svg></span>}</button></div>;
  return <div ref={root} className="ds-session-controls">
    <details ref={details} className="ds-session-details" onKeyDown={event => { if (event.key === "Escape" && details.current?.open) { event.preventDefault(); details.current.open = false; summary.current?.focus(); } }}><summary ref={summary}><span className="ds-session-avatar" aria-hidden="true">{session.displayName.slice(0, 1).toLocaleUpperCase("pt-BR")}</span><span><strong>{session.displayName}</strong><span className="ds-access-help">{text.admin}</span></span></summary><div className="ds-session-panel"><h3>{text.session}</h3><p>{text.sessionHelp}</p><button type="button" className="ds-access-button" onClick={() => { if (details.current) details.current.open = false; summary.current?.focus(); onAccessDenied(); }}>{text.testDenied}</button><button type="button" className="ds-access-button" onClick={() => { if (details.current) details.current.open = false; onSessionExpired(); }}>{text.testExpired}</button></div></details>
    <button type="button" data-session-focus className="ds-access-button" onClick={onLogout}>{text.logout}</button>
  </div>;
}
