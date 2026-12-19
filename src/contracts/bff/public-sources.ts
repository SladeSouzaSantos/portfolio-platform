import type { PublicCareerQuery } from "./public-career.ts";

export const publicSourcePath = "/api/knowledge/public/sources";
export const sourceOwners = ["projects", "experiences", "courses"] as const;
export const sourceClasses = ["declared", "reference", "documented"] as const;
export const sourceTypes = ["documentation", "configuration", "portfolio_record", "source_code", "test", "other", "course_evidence"] as const;
export const sourceTargets = [...sourceOwners, "competencies"] as const;

export type PublicSourceQuery = PublicCareerQuery;
export interface PublicSourceEntry {
  readonly id: string;
  readonly title: string;
  readonly summary: string | null;
  readonly ownerType: typeof sourceOwners[number];
  readonly originType: typeof sourceTypes[number];
  readonly classification: typeof sourceClasses[number];
}
export interface PublicSourceRelation {
  readonly type: typeof sourceTargets[number];
  readonly id: string;
  readonly name: string;
}
export interface PublicSourceDetail {
  readonly entry: PublicSourceEntry;
  readonly url: string | null;
  readonly relations: readonly PublicSourceRelation[];
}
export interface PublicSourcePage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly catalogTotal: number;
  readonly classifications: readonly PublicSourceEntry["classification"][];
  readonly owners: readonly PublicSourceEntry["ownerType"][];
  readonly items: readonly PublicSourceEntry[];
  readonly hasNext: boolean;
}
