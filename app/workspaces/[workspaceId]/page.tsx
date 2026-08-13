import { ActivityTimeline } from "@/app/components/activity/ActivityTimeline";
import { WorkspaceAccessPanel } from "@/app/components/workspaces/WorkspaceAccessPanel";
import { WorkspaceHome } from "@/app/components/workspaces/WorkspaceHome";

export default async function Page({params}:{params:Promise<{workspaceId:string}>}){
  const {workspaceId}=await params;
  return <><WorkspaceHome workspaceId={workspaceId}/><ActivityTimeline workspaceId={workspaceId} title="Atividade do Workspace"/><WorkspaceAccessPanel workspaceId={workspaceId}/></>;
}
