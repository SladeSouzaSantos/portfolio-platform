import { domains, known, studioRecords, type CatalogRecord, type Datum, type Domain } from "@/data/knowledge-studio-demo";
import text from "@/utils/knowledge-studio.pt-BR.json";
import type { AccessAudience } from "./access-presentation";

/** Recorte visual de fixtures fictícias. Dados reais deverão ser filtrados no servidor. */
export function recordsForAudience(audience: AccessAudience): CatalogRecord[] {
  if (audience === "administrative") return studioRecords;
  const visible = studioRecords.filter(record => record.visibility === "public");
  const ids = new Set(visible.map(record => record.id));
  return visible.map(record => ({ ...record, relations: record.relations.filter(reference => ids.has(reference.target)), evidenceIds: record.evidenceIds.filter(id => ids.has(id)) }));
}
export interface Field { key: keyof typeof text.fields; value: Datum<string | number> }
export interface Query { search: string; visibility: "all" | "public" | "private"; quality: "all" | "incomplete"; courseStatus: "all" | "completed"; order: "nameAsc" | "nameDesc" | "idAsc"; page: number; size: number }
export const defaultQuery: Query = { search: "", visibility: "all", quality: "all", courseStatus: "all", order: "nameAsc", page: 1, size: 5 };
export function recordFields(record: CatalogRecord): Field[] {
  switch (record.domain) {
    case "projects": return [{ key: "category", value: known(record.category) }, { key: "architecture", value: record.architecture }, { key: "deliverables", value: record.deliverables }];
    case "experiences": return [{ key: "organization", value: known(record.organization) }, { key: "role", value: known(record.role) }, { key: "start", value: known(record.start) }, { key: "end", value: record.end }];
    case "education": return [{ key: "institution", value: known(record.institution) }, { key: "level", value: known(record.level) }, { key: "status", value: known(record.status) }, { key: "start", value: known(record.start) }, { key: "end", value: record.end }];
    case "courses": return [{ key: "provider", value: known(record.provider) }, { key: "status", value: known(record.status) }, { key: "tracks", value: known(record.tracks.join(" · ")) }, { key: "certificate", value: record.certificate }];
    case "skills": return [{ key: "category", value: known(record.category) }, { key: "association", value: known(record.association) }, { key: "assessment", value: record.assessment }];
    case "sources": return [{ key: "sourceType", value: known(record.sourceType) }, { key: "origin", value: known(record.origin) }, { key: "verification", value: known(record.verification) }, { key: "availability", value: known(record.availability) }, { key: "reference", value: record.reference }, { key: "attachments", value: known(record.attachments.length) }];
    case "snapshots": return [{ key: "version", value: record.version }, { key: "catalogVersion", value: record.catalogVersion }, { key: "generation", value: known(record.generation) }, { key: "hash", value: record.hash }, { key: "ingestion", value: { state: "unknown" } }];
  }
}
export const recordById = (id: string, records: CatalogRecord[]) => records.find(record => record.id === id);
export const references = (record: CatalogRecord) => [...record.relations, ...record.evidenceIds.map(target => ({ target, label: text.evidence }))];
export function issueCount(record: CatalogRecord, records: CatalogRecord[]) { return recordFields(record).filter(field => field.value.state === "missing" || field.value.state === "unknown").length + references(record).filter(reference => !recordById(reference.target, records)).length; }
export function classification(record: CatalogRecord) {
  switch (record.domain) {
    case "projects": return record.category;
    case "experiences": return record.role;
    case "education": case "courses": return record.status;
    case "skills": return record.association;
    case "sources": return record.verification;
    case "snapshots": return record.version.state === "known" ? record.version.value : text.messages.KS_VALUE_MISSING.title;
  }
}
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
export function queryRecords(domain: Domain, query: Query, records: CatalogRecord[]) {
  const all = records.filter(record => record.domain === domain);
  const filtered = all.filter(record => (!query.search || normalize([record.id, record.title, record.summary, classification(record), ...recordFields(record).map(field => field.value.state === "known" ? field.value.value : "")].join(" ")).includes(normalize(query.search))) && (query.visibility === "all" || record.visibility === query.visibility) && (query.quality === "all" || issueCount(record, records) > 0) && (domain !== "courses" || query.courseStatus === "all" || (record.domain === "courses" && record.status === "Concluído")));
  filtered.sort((a, b) => query.order === "idAsc" ? a.id.localeCompare(b.id) : (query.order === "nameDesc" ? -1 : 1) * a.title.localeCompare(b.title, "pt-BR") || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / query.size)), page = Math.min(Math.max(1, query.page), pages);
  return { all, filtered, rows: filtered.slice((page - 1) * query.size, page * query.size), page, pages };
}
export function catalogMetrics(records: CatalogRecord[]) {
  const unique = [...new Map(records.map(record => [record.id, record])).values()];
  return {
    total: unique.length,
    counts: Object.fromEntries(domains.map(domain => [domain, unique.filter(record => record.domain === domain).length])) as Record<Domain, number>,
    completedCourses: unique.filter(record => record.domain === "courses" && record.status === "Concluído").length,
    courseAssociations: unique.reduce((count, record) => count + (record.domain === "courses" ? record.tracks.length : 0), 0),
    attachments: unique.reduce((count, record) => count + (record.domain === "sources" ? record.attachments.length : 0), 0),
    dangling: unique.reduce((count, record) => count + references(record).filter(reference => !recordById(reference.target, records)).length, 0),
    incomplete: unique.filter(record => issueCount(record, records) > 0),
  };
}
export function snapshotComparison(record: CatalogRecord) {
  if (record.domain !== "snapshots" || record.version.state !== "known" || record.catalogVersion.state !== "known") return text.snapshotUnknown;
  return record.version.value === record.catalogVersion.value ? text.snapshotMatches : text.snapshotDivergent;
}
