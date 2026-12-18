import type { publicProjectOrders } from "./public-project-details.ts";

export const publicCareerAreas = ["experiences", "education"] as const;
export type PublicCareerArea = typeof publicCareerAreas[number];

export const publicEducationStatuses = [
  "completed", "in_progress", "pending_completion", "interrupted", "unknown", "planned", "abandoned",
] as const;
export type PublicEducationStatus = typeof publicEducationStatuses[number];

export function isPublicCareerArea(value: string): value is PublicCareerArea {
  return publicCareerAreas.some(area => area === value);
}

export interface PublicCareerQuery {
  readonly page: number;
  readonly size: number;
  readonly q: string;
  readonly filter: string;
  readonly tag: string;
  readonly order: typeof publicProjectOrders[number];
}

export interface PublicCareerEntry {
  readonly id: string;
  readonly title: string;
  readonly organization: string;
  readonly category: string | null;
  readonly status: PublicEducationStatus | null;
  readonly startPeriod: string | null;
  readonly endPeriod: string | null;
  readonly expectedWindow: string | null;
  readonly currentAsOf: string | null;
  readonly tags: readonly string[];
  readonly areas: readonly string[];
}

export interface PublicCareerPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly catalogTotal: number;
  readonly filters: readonly string[];
  readonly tagOptions: readonly string[];
  readonly items: readonly PublicCareerEntry[];
  readonly hasNext: boolean;
}

export interface PublicCareerDetail {
  readonly entry: PublicCareerEntry;
  readonly descriptions: readonly string[];
  readonly projects: readonly { id: string; name: string }[];
}

export function publicCareerPath(area: PublicCareerArea) {
  return `/api/knowledge/public/career/${area}`;
}
