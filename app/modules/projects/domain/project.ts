export const PROJECT_VISIBILITIES = ["private", "organization", "public"] as const;
export const PROJECT_HIERARCHY_TYPES = ["project", "subproject", "module", "discipline", "phase"] as const;

export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];
export type ProjectHierarchyType = (typeof PROJECT_HIERARCHY_TYPES)[number];

export interface Project {
  id: string;
  workspaceId: string;
  parentProjectId: string | null;
  hierarchyType: ProjectHierarchyType;
  name: string;
  description: string;
  ownerUserId: string;
  organizationId: string | null;
  status: string;
  visibility: ProjectVisibility;
  language: string;
  settings: Readonly<Record<string, unknown>>;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  parentProjectId?: string;
  hierarchyType?: ProjectHierarchyType;
  organizationId?: string;
  visibility?: ProjectVisibility;
  language?: string;
  settings?: Readonly<Record<string, unknown>>;
  metadata?: Readonly<Record<string, string>>;
}

