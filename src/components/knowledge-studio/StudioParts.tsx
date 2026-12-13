import type { CatalogRecord, Datum, PreviewState } from "@/data/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";

export function DatumValue({ value }: { value: Datum<string | number> }) {
  if (value.state === "known") return <span className="ks-value" data-value-state="known">{value.value}</span>;
  const key = value.state === "missing" ? "KS_VALUE_MISSING" : value.state === "not-applicable" ? "KS_VALUE_NOT_APPLICABLE" : "KS_VALUE_UNKNOWN";
  return <span data-value-state={value.state} className="text-muted-foreground">{text.messages[key].title}</span>;
}
export function Visibility({ value }: { value: CatalogRecord["visibility"] }) {
  return <span className="ks-badge"><StudioIcon name={value === "private" ? "lock" : "eye"} className="size-ds-md" />{text[value]}</span>;
}
export function PreviewNotice({ state, dashboard = false, onRestore }: { state: PreviewState; dashboard?: boolean; onRestore: () => void }) {
  if (state === "ready") return null;
  const key = state === "loading" ? dashboard ? "KS_DASHBOARD_LOADING" : "KS_RECORDS_LOADING" : state === "empty" ? dashboard ? "KS_DASHBOARD_EMPTY" : "KS_RECORDS_EMPTY" : state === "error" ? dashboard ? "KS_DASHBOARD_ERROR" : "KS_RECORDS_ERROR" : state === "partial" ? "KS_DASHBOARD_PARTIAL_ERROR" : dashboard ? "KS_DASHBOARD_STALE" : "KS_RECORDS_STALE";
  const help = state === "loading" ? text.loadingPreview : state === "empty" ? text.emptyPreview : state === "error" ? text.errorPreview : state === "partial" ? text.partialHelp : text.staleHelp;
  return <div data-assembly-unit="structure" role="status" className={`ks-notice ${state === "error" ? "text-error" : state === "partial" || state === "stale" ? "text-warning" : "text-muted-foreground"}`}><StudioIcon name="info" /><div className="min-w-0"><p className="font-semibold">{text.preview}: {text.messages[key].title}</p><p className="mt-ds-xs text-caption leading-relaxed">{help}</p></div><button type="button" className="ks-button" onClick={onRestore}>{text.restore}</button></div>;
}
export function StudioSkeleton() {
  return <div aria-hidden="true" className="ks-skeleton" data-assembly-unit="panel">{[0, 1, 2, 3, 4].map(index => <div key={index}><span /><span /><span /></div>)}</div>;
}
