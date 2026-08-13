export const PROJECT_VISIBILITIES = ["private", "organization", "public"] as const;
export const PROJECT_HIERARCHY_TYPES = ["project", "subproject", "module", "discipline", "phase"] as const;
export const PROJECT_TYPES = ["design", "construction", "inspection", "survey", "study", "other"] as const;
export const PROJECT_DISCIPLINES = ["architecture", "structures", "hydraulics", "electrical", "topography", "geotechnics", "infrastructure", "sanitation", "multidisciplinary"] as const;
export const PROJECT_STATUSES = ["draft", "active", "on_hold", "completed", "archived"] as const;
export const PROJECT_SORTS = ["name", "created", "updated", "target_date"] as const;

export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];
export type ProjectHierarchyType = (typeof PROJECT_HIERARCHY_TYPES)[number];
export type ProjectType = (typeof PROJECT_TYPES)[number];
export type ProjectDiscipline = (typeof PROJECT_DISCIPLINES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type ProjectSort = (typeof PROJECT_SORTS)[number];

export interface Project {
  id: string;
  workspaceId: string;
  workspaceName: string;
  parentProjectId: string | null;
  hierarchyType: ProjectHierarchyType;
  name: string;
  code: string | null;
  description: string;
  type: ProjectType;
  primaryDiscipline: ProjectDiscipline;
  relatedDisciplines: readonly ProjectDiscipline[];
  ownerUserId: string;
  responsibleUserId: string | null;
  responsibleName: string | null;
  organizationId: string | null;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  language: string;
  timezone: string;
  startDate: string | null;
  targetDate: string | null;
  completedAt: string | null;
  cloudRootFolderId: string | null;
  settings: Readonly<Record<string, unknown>>;
  metadata: Readonly<Record<string, string>>;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  capabilities: { view: boolean; edit: boolean; archive: boolean; manage: boolean };
}

export interface CreateProjectInput {
  workspaceId: string;
  name: string;
  code?: string | null;
  description?: string;
  type?: ProjectType;
  primaryDiscipline?: ProjectDiscipline;
  relatedDisciplines?: readonly ProjectDiscipline[];
  responsibleUserId?: string;
  parentProjectId?: string;
  hierarchyType?: ProjectHierarchyType;
  visibility?: ProjectVisibility;
  language?: string;
  timezone?: string;
  startDate?: string | null;
  targetDate?: string | null;
  settings?: Readonly<Record<string, unknown>>;
  metadata?: Readonly<Record<string, string>>;
}

export interface UpdateProjectInput extends Partial<Omit<CreateProjectInput, "workspaceId">> {
  status?: ProjectStatus;
}

export interface ProjectListQuery {
  workspaceId: string;
  limit: number;
  cursor?: string;
  search?: string;
  status?: ProjectStatus | "all";
  discipline?: ProjectDiscipline;
  responsibleUserId?: string;
  type?: ProjectType;
  sort: ProjectSort;
  direction: "asc" | "desc";
}

const transitions: Readonly<Record<ProjectStatus, readonly ProjectStatus[]>> = {
  draft: ["active", "archived"],
  active: ["on_hold", "completed", "archived"],
  on_hold: ["active", "archived"],
  completed: ["active", "archived"],
  archived: [],
};

export function canTransitionProject(from: ProjectStatus, to: ProjectStatus): boolean {
  return from === to || transitions[from].includes(to);
}
