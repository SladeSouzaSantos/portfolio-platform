import type { PublicCareerQuery } from "./public-career.ts";

export const publicLearningAreas = ["courses","competencies"] as const;
export type PublicLearningArea = typeof publicLearningAreas[number];
export const courseStatuses = ["completed","in_progress","planned","pending_completion","abandoned"] as const;
export const competencyKinds = ["skill","technology"] as const;
export const competencyBases = ["declared","study","practice","professional"] as const;
export const technologyCategories = ["database","framework","infrastructure","language","library","other","platform","tool"] as const;
export const competencyTargets = ["projects","experiences","education","courses"] as const;

export type PublicLearningQuery = PublicCareerQuery;
export interface PublicCourse {
  readonly id: string;
  readonly name: string;
  readonly provider: string;
  readonly status: typeof courseStatuses[number] | null;
  readonly hours: number | null;
  readonly tracks: readonly string[];
}
export interface PublicCompetency {
  readonly id: string;
  readonly name: string;
  readonly kind: typeof competencyKinds[number];
  readonly category: typeof technologyCategories[number] | null;
  readonly contexts: readonly (typeof competencyBases[number])[];
}
export interface PublicLearningRelation {
  readonly type: typeof competencyTargets[number];
  readonly id: string;
  readonly name: string;
  readonly basis: typeof competencyBases[number];
}
export type PublicLearningEntry = PublicCourse | PublicCompetency;
export type PublicLearningDetail = {
  readonly entry: PublicCourse;
  readonly details: {
    readonly completedOn: string | null;
    readonly certificateTitle: string | null;
    readonly evidenceLabel: string | null;
    readonly evidenceUrl: string | null;
  };
} | {
  readonly entry: PublicCompetency;
  readonly details: { readonly relations: readonly PublicLearningRelation[] };
};
export interface PublicLearningPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly catalogTotal: number;
  readonly filters: readonly string[];
  readonly tagOptions: readonly string[];
  readonly items: readonly PublicLearningEntry[];
  readonly hasNext: boolean;
}
export function isPublicLearningArea(value: string): value is PublicLearningArea {
  return publicLearningAreas.some(area => area === value);
}
export function publicLearningPath(area: PublicLearningArea) {
  return `/api/knowledge/public/learning/${area}`;
}
