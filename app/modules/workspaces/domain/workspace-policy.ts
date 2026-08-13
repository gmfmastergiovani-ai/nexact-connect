import type { Workspace, WorkspaceRole } from "./workspace";

const privileged = new Set<WorkspaceRole>(["owner", "administrator"]);

export const WorkspacePolicy = Object.freeze({
  canView(workspace: Workspace): boolean {
    return workspace.status !== "deleted";
  },
  canEdit(workspace: Workspace): boolean {
    return workspace.status === "active" && privileged.has(workspace.membership.role);
  },
  canArchive(workspace: Workspace): boolean {
    return workspace.type !== "personal" && workspace.status === "active" && workspace.membership.role === "owner";
  },
  canManage(workspace: Workspace): boolean {
    return workspace.status === "active" && privileged.has(workspace.membership.role);
  },
});

