import { finishThemeTransition, transitionTheme } from "./theme-transition";

export const THEME_STORAGE_KEY = "portfolio-platform-theme";
const THEME_EVENT = "portfolio-platform-theme-change";
export type ThemePreference = "system" | "light" | "dark";

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

function storedPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(value) ? value : "system";
  } catch {
    return "system";
  }
}

function applyTheme(preference: ThemePreference) {
  document.documentElement.dataset.themePreference = preference;
  // O sistema resolve somente a primeira visita; "system" continua aceito como legado.
  document.documentElement.dataset.theme = preference === "system" ? (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) : preference;
}

export function getThemePreference(): ThemePreference {
  const value = document.documentElement.dataset.themePreference;
  return isThemePreference(value) ? value : "system";
}

export function getServerThemePreference(): ThemePreference {
  return "system";
}

export function getResolvedTheme(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
export function getServerResolvedTheme(): "light" | "dark" { return "light"; }

export function setThemePreference(preference: ThemePreference, origin?: HTMLElement) {
  const resolved = preference === "system" ? getResolvedTheme() : preference;
  const update = () => {
    try { localStorage.setItem(THEME_STORAGE_KEY, preference); } catch {
      // A preferência continua funcionando nesta página quando o armazenamento é bloqueado.
    }
    applyTheme(preference);
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  if (resolved === document.documentElement.dataset.theme) {
    finishThemeTransition();
    update();
  } else transitionTheme(update, origin);
}

export function subscribeToTheme(onChange: () => void) {
  const synchronizeStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      const preference = storedPreference();
      finishThemeTransition(false);
      applyTheme(preference);
      onChange();
    }
  };
  window.addEventListener("storage", synchronizeStorage);
  window.addEventListener(THEME_EVENT, onChange);
  // Reconcilia eventos ocorridos entre o head e a hidratação antes de assumir a assinatura.
  const persisted = storedPreference();
  if (persisted !== getThemePreference()) applyTheme(persisted);
  window.dispatchEvent(new Event("portfolio-platform-theme-ready"));
  return () => {
    window.removeEventListener("storage", synchronizeStorage);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

// Script estático, executado no head antes da pintura; nenhum texto armazenado é avaliado como código.
export const themeInitializationScript = `(()=>{const root=document.documentElement,initial=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";const synchronize=()=>{let preference="system";try{const value=localStorage.getItem("${THEME_STORAGE_KEY}");if(value==="light"||value==="dark")preference=value;}catch{}root.dataset.themePreference=preference;root.dataset.theme=preference==="system"?(root.dataset.theme||initial):preference;};const storage=event=>{if(event.key==="${THEME_STORAGE_KEY}"||event.key===null)synchronize();};synchronize();window.addEventListener("storage",storage);window.addEventListener("portfolio-platform-theme-ready",()=>{window.removeEventListener("storage",storage);},{once:true});})();`;
