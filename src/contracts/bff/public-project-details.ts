export const publicProjectDetailsPath = "/api/knowledge/public/projects/v2";
export const publicProjectNatures = ["personal", "professional", "study", "contribution", "unknown"] as const;
export const publicProjectOrders = ["nameAsc", "nameDesc", "idAsc"] as const;
export type PublicProjectNature = (typeof publicProjectNatures)[number];
export type PublicProjectOrder = (typeof publicProjectOrders)[number];

export interface PublicProjectQuery {
  readonly page: number;
  readonly size: number;
  readonly q: string;
  readonly nature: "" | PublicProjectNature;
  readonly technology: string;
  readonly quality: "all" | "incomplete";
  readonly order: PublicProjectOrder;
}

export interface PublicProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly summary: string | null;
  readonly nature: PublicProjectNature | null;
  readonly applicationType: string | null;
  readonly technologies: readonly string[];
}

export interface PublicProjectDetail extends PublicProjectSummary {
  readonly technicalSummary: string | null;
  readonly repositoryUrl: string | null;
  readonly demoUrl: string | null;
}

export interface PublicProjectDetailsPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly catalogTotal: number;
  readonly technologyOptions: readonly string[];
  readonly hasNext: boolean;
  readonly items: readonly PublicProjectSummary[];
}
