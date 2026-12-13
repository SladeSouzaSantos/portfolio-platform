"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import text from "@/utils/access.pt-BR.json";
import { AccessDialog } from "./AccessDialog";
import type { AccessNotice } from "@/lib/access-presentation";

type Scenario = keyof typeof text.scenarios;
type Errors = { identifier?: string; password?: string };
type Message = { title: string; message: string };
export function AuthenticationPreview({ onClose, onAdministratorPreview, onNotice, messages }: {
  onClose: () => void; onAdministratorPreview: (displayName: string) => void; onNotice: (notice: AccessNotice) => void;
  messages: { invalid: Message; unavailable: Message; denied: Message; expired: Message };
}) {
  const id = useId(), identifier = useRef<HTMLInputElement>(null), password = useRef<HTMLInputElement>(null);
  const [closing, setClosing] = useState(false), afterExit = useRef<(() => void) | null>(null);
  const errorSummary = useRef<HTMLDivElement>(null);
  const loadingHeading = useRef<HTMLHeadingElement>(null), wasLoading = useRef(false);
  const [visible, setVisible] = useState(false), [errors, setErrors] = useState<Errors>({});
  const [scenario, setScenario] = useState<Scenario>("success");
  const [failure, setFailure] = useState<Message | null>(null), [pendingIdentity, setPendingIdentity] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (pendingIdentity !== null) loadingHeading.current?.focus({ preventScroll: true });
    else if (wasLoading.current) identifier.current?.focus({ preventScroll: true });
    wasLoading.current = pendingIdentity !== null;
  }, [pendingIdentity]);
  function dismiss(afterClose?: () => void) {
    if (closing) return;
    afterExit.current = afterClose ?? onClose; setClosing(true);
  }
  function completeExit() {
    const action = afterExit.current ?? onClose;
    afterExit.current = null; action();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid: Errors = {};
    if (!identifier.current?.value.trim()) invalid.identifier = text.requiredIdentifier;
    if (!password.current?.value.length) invalid.password = text.requiredPassword;
    setErrors(invalid); setFailure(null);
    if (invalid.identifier || invalid.password) { (invalid.identifier ? identifier : password).current?.focus(); return; }
    const displayName = identifier.current!.value.trim();
    // A senha só existe no input DOM: não entra em estado, callback, timer, log ou storage.
    password.current!.value = ""; setVisible(false);
    if (scenario === "loading") { setPendingIdentity(displayName); return; }
    if (scenario === "success") { dismiss(() => onAdministratorPreview(displayName)); return; }
    if (scenario === "expired") { dismiss(() => onNotice("expired")); return; }
    setFailure(messages[scenario]);
    requestAnimationFrame(() => errorSummary.current?.focus({ preventScroll: true }));
  }
  return <AccessDialog variant="login" isClosing={closing} onExited={completeExit} title={text.title} description={text.subtitle} additionalDescriptionId={`${id}-demo`} onClose={() => dismiss()}>
    <div id={`${id}-demo`} className="ds-access-callout"><strong>{text.demo}</strong><p>{text.description}</p></div>
    {pendingIdentity !== null ? <section className="ds-access-loading" aria-label={text.loadingTitle}>
      <div aria-busy="true"><h3 ref={loadingHeading} tabIndex={-1}>{text.loadingTitle}</h3><div className="ds-access-progress" aria-hidden="true"><span /><span /><span /></div><p role="status">{text.loadingHelp}</p></div>
      <button type="button" className="ds-access-button ds-access-primary" onClick={() => dismiss(() => onAdministratorPreview(pendingIdentity))}>{text.completeLoading}</button>
      <button type="button" className="ds-access-button" onClick={() => setPendingIdentity(null)}>{text.retry}</button>
    </section> : <form noValidate autoComplete="off" onSubmit={submit} className="ds-access-form">
      {(errors.identifier || errors.password) && <p role="alert" className="ds-access-error">{text.validation}</p>}
      {failure && <div ref={errorSummary} tabIndex={-1} role="alert" className="ds-access-error"><strong>{text.previewPrefix} {failure.title}</strong><p>{failure.message}</p></div>}
      <div className="ds-access-field"><label htmlFor={`${id}-identifier`}>{text.identifier}</label><input id={`${id}-identifier`} ref={identifier} data-initial-focus type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} required aria-invalid={!!errors.identifier} aria-describedby={`${id}-identifier-hint${errors.identifier ? ` ${id}-identifier-error` : ""}`} onChange={() => setErrors(previous => ({ ...previous, identifier: undefined }))} /><p id={`${id}-identifier-hint`} className="ds-access-help">{text.identifierHint}</p>{errors.identifier && <p className="ds-access-error" id={`${id}-identifier-error`}>{errors.identifier}</p>}</div>
      <div className="ds-access-field"><label htmlFor={`${id}-password`}>{text.password}</label><div className="ds-access-password"><input id={`${id}-password`} ref={password} data-secret-input type={visible ? "text" : "password"} autoComplete="off" required aria-invalid={!!errors.password} aria-describedby={`${id}-password-hint${errors.password ? ` ${id}-password-error` : ""}`} onChange={() => setErrors(previous => ({ ...previous, password: undefined }))} /><button type="button" className="ds-access-button ds-access-icon-button" aria-label={visible ? text.hide : text.show} aria-pressed={visible} aria-controls={`${id}-password`} onClick={() => setVisible(value => !value)}><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{visible && <path d="m3 3 18 18" />}</svg></button></div><p className="ds-access-help" id={`${id}-password-hint`}>{text.passwordHint}</p>{errors.password && <p className="ds-access-error" id={`${id}-password-error`}>{errors.password}</p>}</div>
      <details className="ds-access-lab"><summary>{text.scenario}</summary><label><span className="ds-access-help">{text.scenarioHelp}</span><select aria-label={text.scenario} value={scenario} onChange={event => { setScenario(event.target.value as Scenario); setFailure(null); }}>{Object.entries(text.scenarios).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></details>
      <button type="submit" className="ds-access-button ds-access-primary">{text.submit}</button>
    </form>}
    <footer className="ds-access-footer"><p>{text.publicHelp}</p><button type="button" className="ds-access-link" onClick={() => dismiss()}>{text.continuePublic}</button></footer>
  </AccessDialog>;
}
