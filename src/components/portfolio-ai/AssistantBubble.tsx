import type { ComponentPropsWithoutRef } from "react";

type AssistantBubbleProps = ComponentPropsWithoutRef<"article"> & { embedded?: boolean };

export function AssistantBubble({ embedded = false, className = "", ...attributes }: AssistantBubbleProps) {
  const Element = embedded ? "div" : "article";
  const surface = embedded ? "" : "me-auto w-full max-w-full rounded-panel rounded-ss-control border-border bg-surface p-ds-lg shadow-raised [border-width:var(--ds-border-width)] sm:max-w-[calc(100%-var(--ds-space-xl))] sm:p-ds-xl";
  return <Element {...attributes} data-assistant-bubble={embedded ? undefined : ""} className={`space-y-ds-xl text-foreground ${surface} ${className}`} />;
}
