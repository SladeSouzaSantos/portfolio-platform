"use client";

import { ViewTransition, useEffect, useLayoutEffect, useRef, type ReactNode, type ViewTransitionInstance } from "react";
import { usePathname } from "next/navigation";
import { modules } from "@/data/modules";

export function RouteTransition({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const revision = useRef(0);
  const pathname = usePathname();
  const route = useRef({ previous: pathname, current: pathname });
  useLayoutEffect(() => {
    if (pathname === route.current.current) return;
    route.current = { previous: route.current.current, current: pathname };
    const element = root.current;
    if (element) element.dataset.routeState = "pending";
    // Sem captura nativa (fallback/histórico), encerra a apresentação sem entrada tardia.
    const frame = requestAnimationFrame(() => {
      if (element?.dataset.routeState === "pending") {
        element.dataset.routeState = "ready";
        element.dispatchEvent(new Event("platform-page-presented"));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  useEffect(() => () => {
    revision.current += 1;
    document.documentElement.style.removeProperty("--ds-route-width");
    document.documentElement.style.removeProperty("--ds-route-direction");
  }, []);

  function present(instance: ViewTransitionInstance, types: string[]) {
    const current = ++revision.current;
    const element = root.current;
    if (!element) return;
    const documentRoot = document.documentElement;
    const order = ["/", ...modules.map((module) => module.href)];
    const direction = types.includes("platform-back") ? -1 : types.includes("platform-forward") ? 1
      : order.indexOf(route.current.current) < order.indexOf(route.current.previous) ? -1 : 1;
    // Geometria do participante, não uma distância visual arbitrária.
    documentRoot.style.setProperty("--ds-route-width", `${element.getBoundingClientRect().width}px`);
    documentRoot.style.setProperty("--ds-route-direction", String(direction));
    element.dataset.routeState = "transitioning";
    element.dispatchEvent(new Event("platform-page-arriving", { bubbles: true }));
    let finished = false;
    const finish = () => {
      if (current !== revision.current || finished) return;
      finished = true;
      element.dataset.routeState = "ready";
      element.dispatchEvent(new Event("platform-page-presented"));
    };
    const animations = document.getAnimations().filter((animation) => animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.includes(`(${instance.name})`));
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
    return () => {
      finish();
      if (current === revision.current) {
        documentRoot.style.removeProperty("--ds-route-width");
        documentRoot.style.removeProperty("--ds-route-direction");
      }
    };
  }

  return (
    <ViewTransition name="platform-page" default="none" update="ds-page-slide" onUpdate={present}>
      <div ref={root} data-route-shell className="space-y-ds-lg">{children}</div>
    </ViewTransition>
  );
}
