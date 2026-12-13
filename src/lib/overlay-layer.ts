/** Uma camada por documento/dialog; não instala providers nem altera o foco. */
const hosts = new WeakMap<HTMLElement, HTMLDivElement>();

export function overlayHost(anchor: HTMLElement) {
  const owner = anchor.closest<HTMLElement>("dialog[open]") ?? document.body;
  let host = hosts.get(owner);
  if (!host?.isConnected) {
    host = document.createElement("div");
    host.className = "ds-overlay-host";
    host.dataset.overlayHost = "";
    owner.append(host); hosts.set(owner, host);
  }
  return host;
}

/** Portal preserva contexto React, mas a herança CSS precisa ser transferida. */
export function copyOverlayScope(anchor: HTMLElement, overlay: HTMLElement) {
  const source = getComputedStyle(anchor);
  for (let index = 0; index < source.length; index++) {
    const name = source.item(index);
    if (name.startsWith("--ds-")) overlay.style.setProperty(name, source.getPropertyValue(name));
  }
  // A família computada resolve também as variáveis locais geradas por next/font.
  overlay.style.setProperty("--ds-font-sans", source.getPropertyValue("--ds-font-sans").trim() || source.fontFamily);
  overlay.style.direction = source.direction;
  overlay.style.colorScheme = source.colorScheme;
  const moduleName = anchor.closest<HTMLElement>("[data-module]")?.dataset.module;
  if (moduleName) overlay.dataset.module = moduleName;
  else delete overlay.dataset.module;
}
