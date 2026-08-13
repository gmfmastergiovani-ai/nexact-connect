export const WORKSPACE_TYPES = ["personal", "team", "organization"] as const;
export const WORKSPACE_STATUSES = ["active", "archived", "suspended", "deleted"] as const;
export const WORKSPACE_ROLES = ["owner", "administrator", "project_manager", "contributor", "viewer"] as const;

export type WorkspaceType = (typeof WORKSPACE_TYPES)[number];
export type WorkspaceStatus = (typeof WORKSPACE_STATUSES)[number];
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export interface WorkspaceSettings {
  defaultProjectVisibility?: "workspace" | "restricted";
  activityDigest?: "none" | "daily" | "weekly";
}

export interface Workspace {
  id: string;
  ownerUserId: string;
  type: WorkspaceType;
  name: string;
  slug: string;
  description: string;
  status: WorkspaceStatus;
  avatarUrl: string | null;
  language: string;
  timezone: string;
  settings: Readonly<WorkspaceSettings>;
  version: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  membership: { role: WorkspaceRole; capabilities: readonly string[] };
  summary?: { activeProjects: number; members: number; recentFiles: number };
}

export interface CreateWorkspaceInput {
  name: string;
  description?: string;
  type?: WorkspaceType;
  language?: string;
  timezone?: string;
}

export interface UpdateWorkspaceInput {
  name?: string;
  description?: string;
  avatarUrl?: string | null;
  language?: string;
  timezone?: string;
  settings?: WorkspaceSettings;
}

export function workspaceSlug(name: string): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 72) || "workspace";
}
