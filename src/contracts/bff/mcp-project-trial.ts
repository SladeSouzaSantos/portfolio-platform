import type { SafeBffError } from "./errors.ts";

export const projectDetailsTool = "getProjectDetails";
export type ProjectDetailsArguments = Readonly<{ id: string }>;

export type ProjectDetailsTrialResult =
  | { kind: "result"; correlationId: string; detail: { found: false; data: null } | { found: true; data: ProjectDetails } }
  | ({ kind: "error" } & SafeBffError);

export type ProjectDetails = {
  id: string;
  title: string;
  category: string;
  technologies: string[];
  visibility: string;
  description: string;
  sourceType: string;
  role: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  sourceUrl: string | null;
};
