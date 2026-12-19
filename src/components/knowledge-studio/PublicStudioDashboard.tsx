"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  publicCatalogSummaryPath, type PublicCatalogMetric, type PublicCatalogSummary,
} from "@/contracts/bff/public-catalog-summary";
import { domains, type Domain } from "@/data/knowledge-studio-demo";
import { integrationErrorMessage } from "@/lib/integration-messages";
import text from "@/utils/knowledge-studio.pt-BR.json";
import { StudioIcon } from "./StudioIcon";
import { StudioSkeleton } from "./StudioParts";
import { readPublicCatalog } from "./usePublicCatalog";

const labels = text.publicDashboard;
const cards: readonly { area: Domain; metric: PublicCatalogMetric; label: string }[] = [
  { area: "projects", metric: "projects", label: text.areas.projects },
  { area: "experiences", metric: "experiences", label: text.areas.experiences },
  { area: "education", metric: "education", label: text.areas.education },
  { area: "courses", metric: "completedCourses", label: text.completedCourses },
  { area: "skills", metric: "skills", label: labels.skills },
  { area: "sources", metric: "sources", label: text.areas.sources },
];

type DashboardActions = { canNavigate: (area: Domain) => boolean; onNavigate: (area: Domain, completed?: boolean) => void };
type DashboardResult = Awaited<ReturnType<typeof readPublicCatalog<PublicCatalogSummary>>>;

function DashboardLink({ area, children, run, className }: {
  area: Domain; children: ReactNode; run?: () => void; className?: string;
}) {
  const content = <><StudioIcon name={area} /><span>{children}</span>{run && <StudioIcon name="arrow" />}</>;
  return run ? <button type="button" className={className} onClick={run}>{content}</button> : <span>{content}</span>;
}

export function PublicStudioDashboard({ canNavigate, onNavigate }: DashboardActions) {
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState<{ request: number; response: DashboardResult }>();
  const refresh = useCallback(() => setRequest(current => current + 1), []);
  const response = result?.request === request ? result.response : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void readPublicCatalog<PublicCatalogSummary>(publicCatalogSummaryPath, {}, controller.signal).then(response => {
      if (!controller.signal.aborted) setResult({ request, response });
    });
    return () => controller.abort();
  }, [request]);

  useEffect(() => {
    function restore(event: PageTransitionEvent) { if (event.persisted) refresh(); }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [refresh]);

  const data = response && "data" in response ? response.data : undefined;
  const mapValue = (area: Domain, summary: PublicCatalogSummary) => {
    if (area === "skills") return <>
      <span>{summary.skills} {summary.skills === 1 ? labels.skillUnitOne : labels.skillUnit}</span><br />
      <span>{summary.technologies} {summary.technologies === 1 ? labels.technologyUnitOne : labels.technologyUnit}</span>
    </>;
    return summary[area === "snapshots" ? "documents" : area];
  };
  const action = (area: Domain, completed = false) => canNavigate(area) ? () => onNavigate(area, completed) : undefined;
  const status = !response ? request === 0 ? text.messages.KS_DASHBOARD_LOADING.title : text.publicCareer.updating :
    data && Object.values(data).every(count => count === 0) ? labels.empty : "";

  return <section className="ks-dashboard" aria-label={labels.summary} aria-busy={!response}>
    <div className="ks-list-context" data-assembly-unit="structure">
      <p role="status">{status}</p>
      <button type="button" className="ks-text-button" onClick={refresh}>{labels.refresh}</button>
    </div>
    {!response && <StudioSkeleton />}
    {response && "error" in response && <p role="alert" className="ks-notice text-error">{integrationErrorMessage(response.error)}</p>}
    {data && <>
      <section aria-labelledby="ks-public-metrics-title">
        <div className="ks-section-heading" data-assembly-unit="structure"><h3 id="ks-public-metrics-title">{text.metrics}</h3><p>{labels.scope}</p></div>
        <dl className="ks-metrics">
          {cards.map(({ area, metric, label }) => <div key={metric} data-assembly-unit="item">
            <dt><DashboardLink area={area} run={action(area, metric === "completedCourses")}>{label}</DashboardLink></dt>
            <dd data-metric={metric}>{data[metric]}</dd>
          </div>)}
        </dl>
      </section>
      <div className="ks-dashboard-columns">
        <section aria-labelledby="ks-public-map-title">
          <div className="ks-section-heading" data-assembly-unit="structure"><h3 id="ks-public-map-title">{text.catalogMap}</h3></div>
          <div className="ks-table-scroll" data-assembly-unit="panel">
            <table className="ks-table ks-map">
              <caption className="sr-only">{text.catalogMap}</caption>
              <thead><tr><th scope="col">{text.fields.domain}</th><th scope="col">{labels.published}</th></tr></thead>
              <tbody>{domains.map(area => <tr key={area}>
                <th scope="row"><DashboardLink area={area} className="ks-domain-link" run={action(area)}>{area === "snapshots" ? labels.documents : text.areas[area]}</DashboardLink></th>
                <td className="font-mono">{mapValue(area, data)}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>
        <section aria-labelledby="ks-public-context-title">
          <div className="ks-section-heading" data-assembly-unit="structure"><h3 id="ks-public-context-title">{labels.context}</h3></div>
          <dl className="ks-governance-grid" data-assembly-unit="panel">
            <div><dt>{labels.tracks}</dt><dd data-metric="tracks">{data.tracks}</dd></div>
            <div><dt>{labels.certificates}</dt><dd data-metric="coursesWithCertificate">{data.coursesWithCertificate}</dd></div>
            <div><dt>{labels.relations}</dt><dd data-metric="competencyRelations">{data.competencyRelations}</dd></div>
          </dl>
          <div className="ks-inline-note" data-assembly-unit="panel"><StudioIcon name="info" /><p>{labels.relationHelp}</p></div>
        </section>
      </div>
    </>}
  </section>;
}
