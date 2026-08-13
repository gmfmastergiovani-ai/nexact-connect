export interface WorkspaceSummary {
  id:string;name:string;slug:string;description:string;type:"personal"|"team"|"organization";status:"active"|"archived"|"suspended"|"deleted";
  language:string;timezone:string;avatarUrl:string|null;updatedAt:string;membership:{role:string;capabilities:string[]};summary?:{activeProjects:number;members:number;recentFiles:number};
}
export type WorkspacesResponse={data:{items:WorkspaceSummary[];activeWorkspaceId:string;nextCursor:string|null}};
export type WorkspaceResponse={data:{workspace:WorkspaceSummary}};

