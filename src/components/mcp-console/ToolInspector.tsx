"use client";

import { useId } from "react";
import { scenarioLabels, type DemoTool, type Scenario, type JsonObject, type JsonValue } from "@/data/mcp-console-demo";
import { illustrativeSchema, type Validation } from "@/lib/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { CopyJsonButton, JsonCode } from "./JsonViewer";
import { ConsoleMotion } from "./ConsoleMotion";
import { ConsoleIcon } from "./ConsoleIcon";
export type EditorMode = "form" | "json" | "schema";

interface InspectorProps {
  tool: DemoTool; raw: string; mode: EditorMode; validation: Validation; showValidation: boolean; conversionError: boolean;
  scenario: Scenario; busy: boolean; blocked: boolean; explorer: boolean;
  onRaw: (value: string) => void; onMode: (mode: EditorMode) => void; onScenario: (scenario: Scenario) => void;
  onValidate: () => void; onRun: () => void; onReset: () => void; onPlayground: () => void;
}
export function ToolInspector(props: InspectorProps) {
  const { tool, raw, mode, validation, showValidation, conversionError, scenario, busy, blocked, explorer, onRaw, onMode, onScenario, onValidate, onRun, onReset, onPlayground } = props;
  const id = useId();
  let values: JsonObject = {};
  try { values = JSON.parse(raw); } catch { /* O editor JSON mantém o texto inválido. */ }
  const errors = showValidation && !validation.ok ? validation.errors : [];
  const update = (name: string, value: JsonValue | undefined) => { const next = { ...values }; if (value === undefined) delete next[name]; else next[name] = value; onRaw(JSON.stringify(next, null, 2)); };
  return <section aria-labelledby="mcp-tool-title" aria-busy={busy} className="min-w-0 overflow-hidden rounded-panel border-border bg-surface [border-width:var(--ds-border-width)]">
    <header className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
      <div className="flex flex-wrap items-center justify-between gap-ds-sm"><span className="rounded-control bg-muted px-ds-sm py-ds-xs text-caption font-medium text-primary">{tool.domain}</span><span className="font-mono text-caption text-muted-foreground">{text.contract}</span></div>
      <ConsoleMotion identity={tool.name}><h2 id="mcp-tool-title" tabIndex={-1} className="break-all font-mono text-heading-sm font-semibold">{tool.name}</h2><p className="mt-ds-sm text-caption leading-relaxed text-muted-foreground">{tool.description}</p></ConsoleMotion>
      <p id={`${id}-contract`} className="flex items-start gap-ds-sm text-caption leading-relaxed text-muted-foreground"><ConsoleIcon name="info" className="mt-ds-xs size-ds-lg" />{text.contractHelp}</p>
    </header>
    <div role="group" aria-label="Visualização dos parâmetros" className="flex flex-wrap gap-ds-xs border-border px-ds-md [border-block-width:var(--ds-border-width)]">{(["form", "json", "schema"] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} aria-controls={`${id}-editor`} onClick={() => onMode(value)} className="mcp-segment">{value === "form" ? text.form : value === "json" ? text.json : text.schema}</button>)}</div>
    <form noValidate onSubmit={event => { event.preventDefault(); if (explorer) onPlayground(); else onRun(); }} className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
      {conversionError && <div role="status" className="rounded-card border-warning bg-background p-ds-md text-caption [border-width:var(--ds-border-width)]"><strong className="block text-warning">{text.conversion}</strong><p className="mt-ds-xs">{text.conversionHelp}</p></div>}
      <div id={`${id}-editor`}>
        {mode === "schema" ? <div className="space-y-ds-md"><div className="flex items-center justify-between gap-ds-md"><h3 className="text-body font-medium">{text.schema}</h3><CopyJsonButton key={tool.name} value={JSON.stringify(illustrativeSchema(tool), null, 2)} /></div><JsonCode value={illustrativeSchema(tool)} /></div> : mode === "json" ? <div><label htmlFor={`${id}-json`} className="mb-ds-sm block text-body font-medium">{text.jsonLabel}</label><textarea id={`${id}-json`} name="parameters" rows={12} value={raw} onChange={event => onRaw(event.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-invalid={errors.length > 0} aria-describedby={`${id}-json-help${errors.length ? ` ${id}-errors` : ""}`} className="mcp-control resize-y font-mono leading-relaxed" /><p id={`${id}-json-help`} className="mt-ds-sm text-caption text-muted-foreground">{text.jsonHelp}</p></div> : <fieldset disabled={busy} className="space-y-ds-xl"><legend className="sr-only">{text.parameters}</legend>{!tool.fields.length && <p className="rounded-card bg-background p-ds-lg text-caption text-muted-foreground">{text.noParameters}</p>}{tool.fields.map(field => {
          const fieldId = `${id}-${field.name}`, included = Object.hasOwn(values, field.name), error = errors.find(error => error.path === `$.${field.name}`);
          return <div key={field.name}><div className="mb-ds-sm flex flex-wrap items-center justify-between gap-ds-sm"><label htmlFor={fieldId} className="text-caption font-medium">{field.label} <span className="font-normal text-muted-foreground">· {field.required ? text.required : text.optional}</span></label>{!field.required && <label className="inline-flex min-h-(--ds-target-min) items-center gap-ds-sm rounded-control text-caption text-muted-foreground"><input type="checkbox" checked={included} onChange={event => update(field.name, event.target.checked ? tool.example[field.name] ?? (field.type === "integer" ? field.minimum ?? 1 : field.enum?.[0] ?? "") : undefined)} />{text.include} {field.name}</label>}</div>
          {field.enum ? <select id={fieldId} name={field.name} disabled={!field.required && !included} value={typeof values[field.name] === "string" ? String(values[field.name]) : ""} onChange={event => update(field.name, event.target.value)} aria-required={field.required} aria-invalid={!!error} aria-describedby={`${fieldId}-help${error ? ` ${fieldId}-error` : ""}`} className="mcp-control font-mono"><option value="">Selecione um valor</option>{field.enum.map(value => <option key={value}>{value}</option>)}</select> : <input id={fieldId} name={field.name} type={field.type === "integer" ? "number" : field.format === "date" ? "date" : "text"} disabled={!field.required && !included} value={typeof values[field.name] === "number" || typeof values[field.name] === "string" ? String(values[field.name]) : ""} onChange={event => update(field.name, field.type === "integer" && event.target.value !== "" ? Number(event.target.value) : event.target.value)} min={field.minimum} max={field.maximum} step={field.type === "integer" ? 1 : undefined} aria-required={field.required} aria-invalid={!!error} aria-describedby={`${fieldId}-help${error ? ` ${fieldId}-error` : ""}`} className="mcp-control font-mono" />}
          <p id={`${fieldId}-help`} className="mt-ds-sm text-caption leading-relaxed text-muted-foreground">{field.description}</p>{error && <p id={`${fieldId}-error`} className="mt-ds-sm text-caption text-error">{error.path}: {error.message}</p>}</div>;
        })}</fieldset>}
      </div>
      {showValidation && <div id={`${id}-errors`} data-console-errors tabIndex={-1} role="status" aria-live="polite" className={`rounded-card bg-background p-ds-md text-caption ${validation.ok ? "text-success" : "text-error"}`}><p className="font-medium">{validation.ok ? text.validated : validation.syntax ? text.syntax : text.invalid}</p>{errors.length > 0 && <ul className="mt-ds-sm list-disc space-y-ds-xs ps-ds-lg">{errors.map(error => <li key={error.path}><code className="font-mono">{error.path}</code> — {error.message}</li>)}</ul>}</div>}
      <div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={onValidate} className="mcp-button">{text.validate}</button><button type="button" onClick={onReset} disabled={busy} className="mcp-button">{text.reset}</button></div>
      {!explorer && <div className="space-y-ds-sm border-border pt-ds-lg [border-block-start-width:var(--ds-border-width)]"><label htmlFor={`${id}-scenario`} className="block text-caption font-medium">{text.scenario}</label><select id={`${id}-scenario`} value={scenario} onChange={event => onScenario(event.target.value as Scenario)} disabled={busy} aria-describedby={`${id}-scenario-help`} className="mcp-control">{Object.entries(scenarioLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><p id={`${id}-scenario-help`} className="text-caption leading-relaxed text-muted-foreground">{text.scenarioHelp}</p></div>}
      <button type="submit" disabled={busy || blocked} onClick={event => { if (event.detail > 1) event.preventDefault(); }} className="mcp-button mcp-primary w-full"><ConsoleIcon name={explorer ? "arrow" : "play"} />{explorer ? text.openPlayground : busy ? text.running : text.run}</button>
    </form>
  </section>;
}
