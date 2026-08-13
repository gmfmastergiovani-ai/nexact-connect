export const WORKSPACE_ACCESS_ROLES = ["owner", "administrator", "project_manager", "contributor", "viewer"] as const;
export const PROJECT_ACCESS_ROLES = ["project_manager", "editor", "contributor", "viewer"] as const;
export type WorkspaceAccessRole = (typeof WORKSPACE_ACCESS_ROLES)[number];
export type ProjectAccessRole = (typeof PROJECT_ACCESS_ROLES)[number];

const workspaceCapabilities: Record<WorkspaceAccessRole, readonly string[]> = {
  owner: ["workspace.view","workspace.edit","workspace.archive","workspace.manage","project.create","project.edit","project.archive","project.manage"],
  administrator: ["workspace.view","workspace.edit","workspace.manage","project.create","project.edit","project.archive","project.manage"],
  project_manager: ["workspace.view","project.create","project.edit","project.archive","project.manage"],
  contributor: ["workspace.view","project.view","project.contribute"],
  viewer: ["workspace.view","project.view"],
};
const projectCapabilities: Record<ProjectAccessRole, readonly string[]> = {
  project_manager: ["project.view","project.edit","project.archive","project.manage"],
  editor: ["project.view","project.edit","project.contribute"],
  contributor: ["project.view","project.contribute"],
  viewer: ["project.view"],
};

export function normalizeWorkspaceRole(role: string): WorkspaceAccessRole {
  return role === "member" ? "contributor" : WORKSPACE_ACCESS_ROLES.includes(role as WorkspaceAccessRole) ? role as WorkspaceAccessRole : "viewer";
}
export function capabilitiesForWorkspaceRole(role: string) { return workspaceCapabilities[normalizeWorkspaceRole(role)]; }
export function capabilitiesForProjectRole(role: string) { return projectCapabilities[PROJECT_ACCESS_ROLES.includes(role as ProjectAccessRole) ? role as ProjectAccessRole : "viewer"]; }

export type ProjectAccessSnapshot = {
  workspaceStatus:string; workspaceRole:string; visibility:string; ownerUserId:string; actorUserId:string;
  directRole:string|null; teamRole:string|null;
};
export const AccessPolicy = Object.freeze({
  canManageWorkspace(role:string) { return ["owner","administrator"].includes(normalizeWorkspaceRole(role)); },
  canChangeOwner(actorRole:string, targetRole:string) { return normalizeWorkspaceRole(actorRole)==="owner" && normalizeWorkspaceRole(targetRole)!=="owner"; },
  canManageProject(snapshot:ProjectAccessSnapshot) {
    if(snapshot.workspaceStatus!=="active") return false;
    return snapshot.ownerUserId===snapshot.actorUserId || ["owner","administrator","project_manager"].includes(normalizeWorkspaceRole(snapshot.workspaceRole)) || snapshot.directRole==="project_manager" || snapshot.teamRole==="project_manager";
  },
  canViewProject(snapshot:ProjectAccessSnapshot) {
    if(!["active","archived"].includes(snapshot.workspaceStatus)) return false;
    if(snapshot.ownerUserId===snapshot.actorUserId || ["owner","administrator"].includes(normalizeWorkspaceRole(snapshot.workspaceRole))) return true;
    if(snapshot.directRole || snapshot.teamRole) return true;
    return ["workspace","organization","public"].includes(snapshot.visibility);
  },
  canEditProject(snapshot:ProjectAccessSnapshot) {
    if(snapshot.workspaceStatus!=="active") return false;
    if(this.canManageProject(snapshot)) return true;
    return ["editor"].includes(snapshot.directRole??"") || ["editor"].includes(snapshot.teamRole??"") || normalizeWorkspaceRole(snapshot.workspaceRole)==="project_manager";
  },
});
