import type { PublicCareerQuery } from "./public-career.ts";

export const publicDocumentPath = "/api/knowledge/public/documents";
export const documentClasses = ["documentation", "reference"] as const;
export const documentTargets = ["projects", "experiences", "education", "courses"] as const;

export type PublicDocumentQuery = Omit<PublicCareerQuery, "tag">;
export interface PublicDocumentEntry {
  readonly id: string;
  readonly title: string;
  readonly classification: typeof documentClasses[number];
}
export interface PublicDocumentRelation {
  readonly type: typeof documentTargets[number];
  readonly id: string;
  readonly name: string;
}
export interface PublicDocumentDetail {
  readonly entry: PublicDocumentEntry;
  readonly summary: string | null;
  readonly relations: readonly PublicDocumentRelation[];
}
export interface PublicDocumentPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly catalogTotal: number;
  readonly classifications: readonly PublicDocumentEntry["classification"][];
  readonly items: readonly PublicDocumentEntry[];
  readonly hasNext: boolean;
}
