"use client";

import { useId, useState } from "react";
import { mcpArgumentMaxLength, validateMcpArguments } from "@/contracts/bff/mcp-arguments";
import type { McpCatalogTool } from "@/contracts/bff/mcp-catalog";
import text from "@/utils/mcp-console.pt-BR.json";

const copy = text.discovery.arguments;

export function DiscoveredArguments({ tool, onExecute, pending = false }: {
  tool: McpCatalogTool;
  onExecute?: (draft: Readonly<Record<string, string>>) => void;
  pending?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const fields = Object.entries(tool.inputSchema.properties ?? {});
  const issues = checked ? validateMcpArguments(tool, draft) : [];

  function update(field: string, value: string) {
    const next = { ...draft, [field]: value };
    if (value === "") delete next[field];
    setDraft(next);
    setChecked(false);
  }

  return <section aria-labelledby={`${id}-title`} className="space-y-ds-md border-border pt-ds-lg [border-block-start-width:var(--ds-border-width)]">
    <h3 id={`${id}-title`} className="text-body font-medium">{copy.title}</h3>
    <p className="text-caption text-muted-foreground">{onExecute ? text.projectTrial.notice : copy.notice}</p>
    {fields.length ? <fieldset className="min-w-0 space-y-ds-md">
      <legend className="sr-only">{text.parameters}</legend>
      {fields.map(([name, schema], index) => {
        const fieldId = `${id}-${index}`;
        const required = tool.inputSchema.required?.includes(name) ?? false;
        const issue = issues.find(item => "field" in item && item.field === name);
        const describedBy = [
          schema.description && `${fieldId}-description`,
          !schema.enum && `${fieldId}-limit`,
          issue && `${fieldId}-error`,
        ].filter(Boolean).join(" ");
        const control = {
          id: fieldId,
          name,
          required,
          value: draft[name] ?? "",
          "aria-invalid": !!issue,
          "aria-describedby": describedBy || undefined,
          className: "mcp-control font-mono",
        };
        return <div key={name} className="space-y-ds-sm">
          <label htmlFor={fieldId} className="block text-caption font-medium">
            <code className="font-mono">{name}</code>
            <span className="font-normal text-muted-foreground"> · {required ? text.required : text.optional}</span>
          </label>
          {schema.enum ? <select {...control} onChange={event => update(name, event.target.value)}>
            <option value="">{copy.select}</option>
            {schema.enum.map(value => <option key={value} value={value}>{value}</option>)}
          </select> : <input {...control} type="text" spellCheck={false} autoComplete="off"
            maxLength={mcpArgumentMaxLength} onChange={event => update(name, event.target.value)} />}
          {schema.description && <p id={`${fieldId}-description`} className="text-caption text-muted-foreground">{schema.description}</p>}
          {!schema.enum && <p id={`${fieldId}-limit`} className="text-caption text-muted-foreground">{copy.lengthHelp.replace("{max}", String(mcpArgumentMaxLength))}</p>}
          {issue && <p id={`${fieldId}-error`} className="text-caption text-error">{copy.issues[issue.code]}</p>}
        </div>;
      })}
    </fieldset> : <p className="rounded-card bg-background p-ds-md text-caption text-muted-foreground">{copy.empty}</p>}
    <div className="flex flex-wrap gap-ds-sm">
      <button type="button" className="mcp-button" onClick={() => setChecked(true)}>{text.validate}</button>
      {onExecute && <button type="button" disabled={pending} className="mcp-button mcp-primary" onClick={() => {
        setChecked(true);
        if (validateMcpArguments(tool, draft).length === 0) onExecute({ ...draft });
      }}>{text.projectTrial.execute}</button>}
    </div>
    <div role="status" className={`text-caption ${issues.length ? "text-error" : "text-success"}`}>
      {checked && (issues.length ? `${text.invalid}. ${copy.issues[issues[0].code]}` : copy.valid)}
    </div>
  </section>;
}
