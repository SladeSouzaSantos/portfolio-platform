import { getReducedMotion, subscribeReducedMotion } from "./motion-preference";

// A apresentação é cancelável; o estado do tema continua pertencendo a theme.ts.
let revision = 0;
let dispose: (() => void) | undefined;
let completePending: (() => void) | undefined;

export function finishThemeTransition(commitPending = true) {
  if (commitPending) completePending?.();
  dispose?.();
  dispose = undefined;
  completePending = undefined;
  revision += 1;
}

export function transitionTheme(update: () => void, origin?: HTMLElement) {
  finishThemeTransition();
  const current = revision;
  let committed = false;
  const commit = () => { if (!committed) { committed = true; update(); } };
  const root = document.documentElement;
  if (getReducedMotion() || document.hidden) { commit(); return; }
  completePending = commit;
  const style = getComputedStyle(root);
  const token = style.getPropertyValue("--ds-theme-duration").trim();
  const duration = Number.parseFloat(token) * (token.endsWith("ms") ? 1 : 1000);
  const easing = style.getPropertyValue("--ds-theme-ease").trim();
  const controller = new AbortController();
  let transition: ViewTransition | undefined;
  let animation: Animation | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsubscribe = () => {};
  const cleanup = () => {
    controller.abort();
    unsubscribe();
    clearTimeout(timer);
    animation?.cancel();
    transition?.skipTransition();
    if (current === revision) delete root.dataset.themeTransition;
  };
  dispose = cleanup;
  const finish = () => { if (current === revision) { cleanup(); dispose = undefined; completePending = undefined; } };
  const interrupt = () => { transition?.skipTransition(); commit(); animation?.finish(); finish(); };
  window.addEventListener("resize", interrupt, { signal: controller.signal });
  document.addEventListener("visibilitychange", interrupt, { signal: controller.signal });
  unsubscribe = subscribeReducedMotion(interrupt);
  for (const type of ["pointerdown", "keydown"] as const) {
    document.addEventListener(type, (event) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-theme-control]")) interrupt();
    }, { capture: true, signal: controller.signal });
  }
  document.addEventListener("selectionchange", () => {
    if (!getSelection()?.isCollapsed) interrupt();
  }, { signal: controller.signal });
  if (!document.startViewTransition) {
    root.dataset.themeTransition = "fallback";
    commit();
    timer = setTimeout(finish, duration);
    return;
  }
  const box = origin?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : innerWidth / 2;
  const y = box ? box.top + box.height / 2 : 0;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.themeTransition = "reveal";
  try {
    transition = document.startViewTransition(() => {
      if (current === revision) commit();
    });
    void transition.ready.then(() => {
      if (current !== revision) return;
      animation = root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
        duration, easing, pseudoElement: "::view-transition-new(root)",
      });
    }).catch(() => { /* A atualização funcional independe dos snapshots. */ });
    void transition.finished.then(finish, finish);
  } catch {
    commit();
    finish();
  }
}
