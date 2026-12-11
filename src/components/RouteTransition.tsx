"use client";

import { ViewTransition, useEffect, useRef, type ReactNode, type ViewTransitionInstance } from "react";

export function RouteTransition({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const revision = useRef(0);
  useEffect(() => () => { revision.current += 1; }, []);

  function present(instance: ViewTransitionInstance) {
    const current = ++revision.current;
    const element = root.current;
    if (!element) return;
    element.dataset.routeState = "transitioning";
    const finish = () => {
      if (current !== revision.current) return;
      element.dataset.routeState = "ready";
      element.dispatchEvent(new Event("platform-page-presented"));
    };
    const animations = document.getAnimations().filter((animation) => animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.includes(`(${instance.name})`));
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
    return finish;
  }

  return (
    <ViewTransition name="platform-page" default="none" update={{ default: "ds-page-fade", "platform-forward": "ds-page-forward", "platform-back": "ds-page-back" }} onUpdate={present}>
      <div ref={root} data-route-shell className="space-y-ds-lg">{children}</div>
    </ViewTransition>
  );
}
