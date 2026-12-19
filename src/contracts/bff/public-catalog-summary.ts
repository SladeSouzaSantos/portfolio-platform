export const publicCatalogSummaryPath = "/api/knowledge/public/summary";
export const publicCatalogMetrics = [
  "projects", "experiences", "education", "courses", "completedCourses", "coursesWithCertificate",
  "tracks", "skills", "technologies", "competencyRelations", "sources", "documents",
] as const;
export type PublicCatalogMetric = typeof publicCatalogMetrics[number];
export type PublicCatalogSummary = Readonly<Record<PublicCatalogMetric, number>>;
