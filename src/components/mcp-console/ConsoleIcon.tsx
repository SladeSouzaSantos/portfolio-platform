const paths = {
  terminal: "m5 7 4 5-4 5m7 0h7", search: "m16 16 4 4M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  tools: "M5 4h5v5H5Zm9 0h5v5h-5ZM5 14h5v5H5Zm9 0h5v5h-5Z", overview: "M4 19V5h16v14Zm0-9h16M10 10v9",
  history: "M4 5v5h5M4 10a8 8 0 1 1 1 7m7-11v6l4 2", settings: "M4 6h16M9 3v6M4 12h16m11-3v6M4 18h16m-11-3v6",
  play: "m8 4 12 8-12 8Z", code: "m8 5-6 7 6 7m8-14 6 7-6 7", copy: "M8 8h12v12H8ZM4 15V4h11",
  check: "m5 12 4 4L20 5", info: "M12 11v6m0-11v1m10 5a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  arrow: "M4 12h16m-6-6 6 6-6 6", chevron: "m6 9 6 6 6-6", close: "m6 6 12 12M6 18 18 6",
};
export function ConsoleIcon({ name, className = "size-ds-lg" }: { name: keyof typeof paths; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}><path d={paths[name]} /></svg>;
}
