"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { AccessDialog } from "@/components/access/AccessDialog";
import type { AdministrativeOperation } from "@/lib/access-presentation";
import type { CatalogRecord, Domain } from "@/data/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";

export interface OperationPreview { operation: AdministrativeOperation; domain: Domain; record?: CatalogRecord }
export function AdministrativePreview({ value, onClose }: { value: OperationPreview; onClose: () => void }) {
  const id = useId(), name = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false), [validated, setValidated] = useState(false);
  const editable = value.operation === "create" || value.operation === "update";
  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editable && !name.current?.value.trim()) { setError(true); name.current?.focus(); return; }
    setError(false); setValidated(true);
  }
  return <AccessDialog title={text.administration.operations[value.operation]} description={`${text.areas[value.domain]} · ${text.administration.previewOnly}`} onClose={onClose}>
    <div className="ds-access-callout"><strong>{text.local}</strong><p>{text.writeHelp}</p></div>
    {value.record && <p className="ks-operation-record"><span className="ks-record-id">{value.record.id}</span><strong>{value.record.title}</strong></p>}
    <form className="ds-access-form" noValidate onSubmit={validate}>
      {editable && <><div className="ds-access-field"><label htmlFor={`${id}-name`}>{text.administration.recordName}</label><input id={`${id}-name`} data-initial-focus ref={name} defaultValue={value.record?.title ?? ""} required aria-invalid={error} aria-describedby={error ? `${id}-error` : undefined} onChange={() => { setError(false); setValidated(false); }} />{error && <p id={`${id}-error`} className="ds-access-error" role="alert">{text.administration.requiredName}</p>}</div><div className="ds-access-field"><label htmlFor={`${id}-description`}>{text.administration.recordDescription}</label><textarea id={`${id}-description`} className="ks-control" rows={4} defaultValue={value.record?.summary ?? ""} onChange={() => setValidated(false)} /></div></>}
      {value.operation === "delete" && <p className="text-error">{text.administration.deleteHelp}</p>}
      {!editable && value.operation !== "delete" && <p>{text.administration.integrationHelp}</p>}
      {validated && <p role="status" className="ks-operation-result">{text.administration.validated}</p>}
      <button type="submit" className={`ds-access-button ${value.operation === "delete" ? "ds-access-danger" : "ds-access-primary"}`}>{value.operation === "delete" ? text.administration.confirmDelete : text.administration.validate}</button>
      <button type="button" className="ds-access-button" onClick={onClose}>{text.administration.cancel}</button>
    </form>
  </AccessDialog>;
}
