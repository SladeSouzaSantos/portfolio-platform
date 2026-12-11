// Coordenadas intrínsecas do SVG; não definem uma escala visual ou novos tokens.
export const menuIconPaths = {
  closed: ["M4 6L20 6", "M4 12L20 12", "M4 18L20 18"],
  open: ["M6 6L18 18", "M12 12L12 12", "M6 18L18 6"],
};

export function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" aria-hidden="true" focusable="false" className="size-ds-xl shrink-0">
      {menuIconPaths.closed.map((d, index) => <path key={index} data-menu-line data-expanding-icon d={d} />)}
    </svg>
  );
}
