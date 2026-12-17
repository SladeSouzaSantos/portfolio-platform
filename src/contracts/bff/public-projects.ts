export const publicProjectsPath = "/api/knowledge/public/projects";
export const publicProjectsMaxPage = 10_001;

export interface PublicProjectsPage {
  readonly page: number;
  readonly size: number;
  readonly total: number;
  readonly hasNext: boolean;
  readonly items: readonly Readonly<{ id: string; name: string }>[];
}
