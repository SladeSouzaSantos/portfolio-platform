const STORAGE_KEY = "portfolio-platform-reduced-motion";
const READY_EVENT = "portfolio-platform-motion-ready";
let manual = false;
let initialized = false;
const listeners = new Set<() => void>();

function getManualReducedMotion() {
  if (!initialized) {
    try { manual = localStorage.getItem(STORAGE_KEY) === "true"; } catch { /* Preferência da sessão. */ }
    initialized = true;
  }
  return manual;
}

export function getSystemReducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
export function getReducedMotion() { return getManualReducedMotion() || getSystemReducedMotion(); }
export function getServerReducedMotion() { return false; }

function synchronize() {
  document.documentElement.dataset.reducedMotion = String(getReducedMotion());
}

export function setReducedMotion(value: boolean) {
  manual = value;
  initialized = true;
  try { localStorage.setItem(STORAGE_KEY, String(value)); } catch { /* Preferência da sessão. */ }
  synchronize();
  listeners.forEach((listener) => listener());
  if (getReducedMotion()) document.getAnimations().forEach((animation) => {
    const timing = animation.effect?.getComputedTiming();
    if (timing && Number.isFinite(timing.endTime)) animation.finish();
  });
}

let disconnect: (() => void) | undefined;
export function subscribeReducedMotion(onChange: () => void) {
  listeners.add(onChange);
  if (!disconnect) {
    const controller = new AbortController();
    const notify = () => { synchronize(); listeners.forEach((listener) => listener()); };
    window.addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEY || event.key === null) { initialized = false; notify(); }
    }, { signal: controller.signal });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", notify, { signal: controller.signal });
    disconnect = () => controller.abort();
    synchronize();
    window.dispatchEvent(new Event(READY_EVENT));
  }
  return () => {
    listeners.delete(onChange);
    if (!listeners.size) { disconnect?.(); disconnect = undefined; }
  };
}

// Resolve antes da pintura, sem depender da hidratação dos controles.
export const motionInitializationScript = `(()=>{const root=document.documentElement,media=matchMedia("(prefers-reduced-motion: reduce)");const sync=()=>{let manual=false;try{manual=localStorage.getItem("${STORAGE_KEY}")==="true";}catch{}root.dataset.reducedMotion=String(manual||media.matches);};const storage=event=>{if(event.key==="${STORAGE_KEY}"||event.key===null)sync();};sync();media.addEventListener("change",sync);window.addEventListener("storage",storage);window.addEventListener("${READY_EVENT}",()=>{media.removeEventListener("change",sync);window.removeEventListener("storage",storage);},{once:true});})();`;
