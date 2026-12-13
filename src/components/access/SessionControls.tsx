"use client";

import { useEffect, useRef } from "react";
import type { SessionPresentation, SessionPresentationActions } from "@/lib/access-presentation";
import text from "@/utils/access.pt-BR.json";
import "./access.css";

export function SessionControls({ session, onLogin, onLogout, onAccessDenied, onSessionExpired }: { session: SessionPresentation } & SessionPresentationActions) {
  const details = useRef<HTMLDetailsElement>(null), summary = useRef<HTMLElement>(null);
  useEffect(() => {
    const abort = new AbortController();
    document.addEventListener("pointerdown", event => { if (details.current && !details.current.contains(event.target as Node)) details.current.open = false; }, { signal: abort.signal });
    return () => abort.abort();
  }, []);
  if (session.kind === "visitor") return <div className="ds-session-controls"><span className="ds-session-scope">{text.visitor}</span><button type="button" data-session-focus className="ds-access-button ds-access-primary" onClick={onLogin}>{text.login}</button></div>;
  return <div className="ds-session-controls">
    <details ref={details} className="ds-session-details" onKeyDown={event => { if (event.key === "Escape" && details.current?.open) { event.preventDefault(); details.current.open = false; summary.current?.focus(); } }}><summary ref={summary}><span className="ds-session-avatar" aria-hidden="true">{session.displayName.slice(0, 1).toLocaleUpperCase("pt-BR")}</span><span><strong>{session.displayName}</strong><span className="ds-access-help">{text.admin}</span></span></summary><div className="ds-session-panel"><h3>{text.session}</h3><p>{text.sessionHelp}</p><button type="button" className="ds-access-button" onClick={() => { if (details.current) details.current.open = false; summary.current?.focus(); onAccessDenied(); }}>{text.testDenied}</button><button type="button" className="ds-access-button" onClick={() => { if (details.current) details.current.open = false; onSessionExpired(); }}>{text.testExpired}</button></div></details>
    <button type="button" data-session-focus className="ds-access-button" onClick={onLogout}>{text.logout}</button>
  </div>;
}
