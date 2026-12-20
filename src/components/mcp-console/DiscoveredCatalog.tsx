"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { mcpCatalogPath, type McpCatalog } from "@/contracts/bff/mcp-catalog";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/mcp-console.pt-BR.json";
import { ConsoleMotion } from "./ConsoleMotion";
import { DiscoveredArguments } from "./DiscoveredArguments";
import { ToolCatalog } from "./ToolCatalog";
import { ToolSchema } from "./ToolSchema";

type State = { kind: "loading" } | { kind: "ready"; catalog: McpCatalog } | { kind: "error"; code: unknown };
const copy = text.discovery;

export function DiscoveredCatalog() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [generation, setGeneration] = useState(0);
  const [selected, setSelected] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const focusDetails = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;
    function clear() {
      controller.abort();
      clearTimeout(expiryTimer);
    }
    function restore(event: PageTransitionEvent) {
      if (!event.persisted) return;
      setGeneration(value => value + 1);
    }
    function hide() {
      clear();
      setState({ kind: "loading" });
    }
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);

    async function load() {
      try {
        const response = await fetch(mcpCatalogPath, {
          method: "GET", credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal,
        });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setState({ kind: "error", code: body?.code });
          return;
        }
        const catalog: McpCatalog = body;
        if (!Array.isArray(catalog?.tools) || typeof catalog.version !== "string" || !Number.isSafeInteger(catalog.expiresAt)) {
          setState({ kind: "error", code: "UPSTREAM_RESPONSE_INVALID" });
          return;
        }
        const remaining = catalog.expiresAt - Date.now();
        if (remaining <= 0) {
          setState({ kind: "error", code: "SESSION_EXPIRED" });
          return;
        }
        expiryTimer = setTimeout(() => setState({ kind: "error", code: "SESSION_EXPIRED" }), Math.min(remaining, 2_147_483_647));
        setState({ kind: "ready", catalog });
      } catch {
        if (!controller.signal.aborted) setState({ kind: "error", code: "UPSTREAM_UNAVAILABLE" });
      }
    }
    void load();
    return () => {
      clear();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, [generation]);

  const catalog = state.kind === "ready" ? state.catalog : undefined;
  const tool = catalog?.tools.find(item => item.name === selected);
  useEffect(() => {
    if (tool && focusDetails.current) {
      focusDetails.current = false;
      title.current?.focus({ preventScroll: true });
    }
  }, [tool]);

  return <div className="space-y-ds-md" aria-busy={state.kind === "loading"}>
    <div className="flex flex-wrap items-center justify-between gap-ds-md">
      <p role="status" aria-live="polite" className="text-caption text-muted-foreground">
        {state.kind === "loading" ? copy.loading : catalog ? (catalog.tools.length ? `${copy.version} · ${catalog.version}` : copy.empty) : null}
      </p>
      <button type="button" className="mcp-button" onClick={() => {
        setState({ kind: "loading" });
        setGeneration(value => value + 1);
      }}>{copy.refresh}</button>
    </div>
    {state.kind === "error" && <p role="alert" className="rounded-card border-border bg-surface p-ds-lg [border-width:var(--ds-border-width)]">{integrationErrorMessage(state.code)}</p>}
    {catalog && catalog.tools.length > 0 && <div className="mcp-workspace mcp-explorer">
      <ToolCatalog tools={catalog.tools.map(item => ({
        ...item,
        domain: Object.keys(item.inputSchema.properties ?? {}).length ? copy.withParameters : copy.withoutParameters,
      }))} selected={tool?.name} onSelect={name => {
        if (selected !== name) focusDetails.current = true;
        setSelected(name);
      }} state="ready" busy={false} onRestore={() => {}} alwaysExpanded discovery />
      <section aria-labelledby="mcp-discovered-tool-title" className="min-w-0 space-y-ds-lg rounded-panel border-border bg-surface p-ds-lg [border-width:var(--ds-border-width)] lg:p-ds-xl">
        <ConsoleMotion identity={tool?.name ?? ""}>
          <h2 id="mcp-discovered-tool-title" ref={title} tabIndex={-1} className="mcp-technical-name font-mono font-semibold">{tool?.name ?? copy.select}</h2>
          {tool && <p className="mt-ds-sm text-caption leading-relaxed text-muted-foreground">{tool.description}</p>}
        </ConsoleMotion>
        {tool && <Fragment key={tool.name}>
          <DiscoveredArguments tool={tool} />
          <ToolSchema value={tool.inputSchema} />
        </Fragment>}
      </section>
    </div>}
  </div>;
}
