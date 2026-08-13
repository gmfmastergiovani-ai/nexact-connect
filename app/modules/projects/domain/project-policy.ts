export type ProjectWorkspaceAccess = { workspaceStatus: string; role: string; capabilities: readonly string[] };

const privileged = new Set(["owner", "administrator"]);

export const ProjectPolicy = Object.freeze({
  canViewProject(access: ProjectWorkspaceAccess): boolean {
    return access.workspaceStatus === "active" || access.workspaceStatus === "archived";
  },
  canCreateProject(access: ProjectWorkspaceAccess): boolean {
    return access.workspaceStatus === "active" && (privileged.has(access.role) || access.capabilities.includes("project.create"));
  },
  canEditProject(access: ProjectWorkspaceAccess): boolean {
    return access.workspaceStatus === "active" && (privileged.has(access.role) || access.capabilities.includes("project.edit"));
  },
  canArchiveProject(access: ProjectWorkspaceAccess): boolean {
    return access.workspaceStatus === "active" && (privileged.has(access.role) || access.capabilities.includes("project.archive"));
  },
  canManageProject(access: ProjectWorkspaceAccess): boolean {
    return access.workspaceStatus === "active" && (privileged.has(access.role) || access.capabilities.includes("project.manage"));
  },
});
