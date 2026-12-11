const STORAGE_KEY = "portfolio-platform-ambient-paused";
const CHANGE_EVENT = "portfolio-platform-ambient-change";
let paused = false;
let initialized = false;

export function getAmbientPaused() {
  if (!initialized) {
    try { paused = localStorage.getItem(STORAGE_KEY) === "true"; } catch { /* Sessão local. */ }
    initialized = true;
  }
  return paused;
}

export function getServerAmbientPaused() { return false; }

export function setAmbientPaused(value: boolean) {
  paused = value;
  initialized = true;
  try { localStorage.setItem(STORAGE_KEY, String(value)); } catch { /* Sessão local. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeAmbient(onChange: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) { initialized = false; onChange(); }
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", storage);
  };
}

export function getReducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
export function getServerReducedMotion() { return false; }
export function subscribeReducedMotion(onChange: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
