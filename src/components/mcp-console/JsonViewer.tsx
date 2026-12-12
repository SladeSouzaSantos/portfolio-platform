"use client";

import { useEffect, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { getReducedMotion, subscribeReducedMotion } from "@/lib/motion-preference";
import { Tooltip } from "@/components/Tooltip";
import type { JsonValue } from "@/data/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleIcon } from "./ConsoleIcon";
gsap.registerPlugin(useGSAP, CustomEase);

export function CopyJsonButton({ value, excerpt = false }: { value: string; excerpt?: boolean }) {
  const [status, setStatus] = useState<"idle" | "copying" | "success" | "error">("idle");
  const busy = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const label = status === "copying" ? text.copying : status === "success" ? text.copied : excerpt ? text.copyExcerpt : text.copy;
  async function copy() {
    if (busy.current) return;
    busy.current = true; setStatus("copying");
    try { await navigator.clipboard.writeText(value); if (mounted.current) setStatus("success"); }
    catch { if (mounted.current) setStatus("error"); }
    finally { busy.current = false; }
  }
  return <div className="shrink-0">
    <Tooltip content={status === "error" ? text.copyErrorHelp : label}><button type="button" aria-label={label} aria-disabled={status === "copying"} aria-busy={status === "copying"} onClick={copy} data-console-copy={status} className={`ds-press inline-flex size-(--ds-target-min) items-center justify-center rounded-control border-control-border bg-surface [border-width:var(--ds-border-width)] hover:bg-muted ${status === "success" ? "text-success" : status === "error" ? "text-error" : "text-primary"}`}><span key={status} className="ds-icon-enter"><ConsoleIcon name={status === "success" ? "check" : status === "error" ? "info" : "copy"} /></span></button></Tooltip>
    <span role="status" aria-atomic="true" className="sr-only">{status === "success" ? text.copied : status === "error" ? text.copyErrorHelp : status === "copying" ? text.copying : ""}</span>
  </div>;
}

export function JsonCode({ value }: { value: JsonValue }) {
  const source = JSON.stringify(value, null, 2), nodes: ReactNode[] = [];
  const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
  let previous = 0;
  for (const match of source.matchAll(regex)) {
    const index = match.index;
    nodes.push(source.slice(previous, index));
    nodes.push(<span key={index} className={match[2] ? "text-muted-foreground" : match[1] ? "text-primary" : match[3] ? "text-info" : "text-foreground"}>{match[0]}</span>);
    previous = index + match[0].length;
  }
  nodes.push(source.slice(previous));
  return <CodeFrame source={source}><pre tabIndex={0} aria-label={text.jsonReadonly} className="mcp-json-code"><code>{nodes}</code></pre></CodeFrame>;
}

function CodeFrame({ source, children }: { source: string; children: ReactNode }) {
  const gutter = useRef<HTMLPreElement>(null);
  return <div className="mcp-json-shell" onScrollCapture={event => { if (gutter.current && event.target instanceof HTMLElement && event.target !== gutter.current) gutter.current.scrollTop = event.target.scrollTop; }}><pre ref={gutter} aria-hidden="true" className="mcp-json-gutter max-h-[calc(var(--ds-space-4xl)*8)] overflow-hidden">{source.split("\n").map((_, index) => index + 1).join("\n")}</pre>{children}</div>;
}

export function JsonEditor({ value, onValue, ...props }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> & { value: string; onValue: (value: string) => void }) {
  return <div className="mcp-json-editor"><CodeFrame source={value}><textarea {...props} value={value} wrap="off" onChange={event => onValue(event.target.value)} /></CodeFrame></div>;
}

export function JsonTree({ value, label = "resultado", depth = 0 }: { value: JsonValue; label?: string; depth?: number }) {
  const root = useRef<HTMLDetailsElement>(null);
  useGSAP((_, safe) => {
    const details = root.current, panel = details?.querySelector<HTMLElement>(":scope > [data-tree-content]"), summary = details?.querySelector("summary");
    if (!details || !panel || !summary || !safe) return;
    let tween: gsap.core.Tween | undefined;
    let expanded = details.open;
    const style = getComputedStyle(details);
    const ease = CustomEase.create("mcp-tree", style.getPropertyValue("--ds-motion-enter-ease").trim().replace(/^cubic-bezier\(|\)$/g, ""));
    const settle = () => { tween?.kill(); details.open = expanded; panel.inert = !expanded; panel.style.removeProperty("height"); panel.style.removeProperty("overflow"); panel.style.removeProperty("opacity"); };
    const click = safe((event: MouseEvent) => {
      event.preventDefault();
      expanded = !expanded;
      if (getReducedMotion() || event.detail === 0) { settle(); return; }
      const height = details.open ? panel.getBoundingClientRect().height : 0;
      tween?.kill(); details.open = true; panel.inert = !expanded;
      gsap.set(panel, { height, overflow: "clip" });
      const duration = style.getPropertyValue("--ds-duration-slow").trim();
      tween = gsap.to(panel, { height: expanded ? panel.scrollHeight : 0, opacity: expanded ? 1 : 0, duration: parseFloat(duration) / (duration.endsWith("ms") ? 1000 : 1), ease, onComplete: settle });
    });
    summary.addEventListener("click", click);
    const unsubscribe = subscribeReducedMotion(() => { if (getReducedMotion()) settle(); });
    window.addEventListener("resize", settle);
    return () => { summary.removeEventListener("click", click); window.removeEventListener("resize", settle); unsubscribe(); tween?.kill(); };
  }, { scope: root, dependencies: [value], revertOnUpdate: true });
  if (value === null || typeof value !== "object" || depth >= 5) return <p className="break-words font-mono text-caption leading-relaxed"><span className="text-muted-foreground">{label}: </span><span className="text-primary">{JSON.stringify(value)}</span></p>;
  const entries = Object.entries(value);
  return <details ref={root} open={depth < 1} className="mcp-tree min-w-0 rounded-card">
    <summary className="min-h-(--ds-target-min) cursor-pointer break-words rounded-control py-ds-sm font-mono text-caption font-medium">{label} <span className="font-normal text-muted-foreground">{Array.isArray(value) ? `[${entries.length} itens]` : `{${entries.length} campos}`}</span></summary>
    <div data-tree-content className="ms-ds-sm space-y-ds-md border-border ps-ds-md [border-inline-start-width:var(--ds-border-width)]">{entries.map(([key, child]) => <JsonTree key={key} label={typeof child === "object" && child !== null && !Array.isArray(child) && typeof child.name === "string" ? `${key} · ${child.name}` : key} value={child} depth={depth + 1} />)}{!entries.length && <p className="font-mono text-caption text-muted-foreground">{Array.isArray(value) ? "[]" : "{}"}</p>}</div>
  </details>;
}
