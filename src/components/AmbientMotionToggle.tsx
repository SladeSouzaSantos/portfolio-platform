"use client";

import { useSyncExternalStore } from "react";
import { getAmbientPaused, getServerAmbientPaused, subscribeAmbient, setAmbientPaused, getReducedMotion, getServerReducedMotion, subscribeReducedMotion } from "@/lib/ambient-preference";
import messages from "@/utils/pt-BR.json";

export function AmbientMotionToggle() {
  const paused = useSyncExternalStore(subscribeAmbient, getAmbientPaused, getServerAmbientPaused);
  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  return (
    <button type="button" disabled={reduced} onClick={() => setAmbientPaused(!paused)}
      className="ds-press inline-flex min-h-(--ds-target-min) items-center self-start rounded-control border-control-border px-ds-md py-ds-sm text-caption text-muted-foreground [border-width:var(--ds-border-width)] hover:bg-background hover:text-foreground disabled:cursor-not-allowed">
      {reduced ? messages.PLATFORM_AMBIENT_REDUCED : paused ? messages.PLATFORM_AMBIENT_RESUME : messages.PLATFORM_AMBIENT_PAUSE}
    </button>
  );
}
