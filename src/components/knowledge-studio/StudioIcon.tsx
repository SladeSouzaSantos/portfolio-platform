const paths = {
  dashboard: "M3 3h7v7H3Zm11 0h7v5h-7ZM3 14h7v7H3Zm11-2h7v9h-7Z",
  projects: "M3 6h7l2 2h9v12H3Zm0 0V4h7l2 2",
  experiences: "M3 7h18v13H3Zm5 0V3h8v4M3 12h18m-11-2v4h4v-4",
  education: "m2 9 10-5 10 5-10 5Zm4 2v6q6 5 12 0v-6m4-2v9",
  courses: "M5 3h14v18l-7-4-7 4Zm4 5h6m-6 4h6",
  skills: "m8 5-6 7 6 7m8-14 6 7-6 7m-3-16-2 18",
  sources: "M14 3H5v18h14V8Zm0 0v5h5M8 12h8m-8 4h5",
  snapshots: "m3 7 9-4 9 4-9 4Zm0 5 9 4 9-4M3 17l9 4 9-4",
  panel: "M3 4h18v16H3Zm6 0v16m5-12 3 4-3 4", close: "m6 6 12 12M6 18 18 6", arrow: "M4 12h16m-6-6 6 6-6 6",
  search: "m16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z", info: "M12 11v6m0-11v1m10 5a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  check: "m5 12 4 4L20 5", lock: "M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4", eye: "M2 12q10-14 20 0-10 14-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z", chevron: "m6 9 6 6 6-6",
};
export type StudioIconName = keyof typeof paths;
export function StudioIcon({ name, className = "size-ds-lg" }: { name: StudioIconName; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--ds-focus-width)" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={paths[name]} /></svg>;
}
