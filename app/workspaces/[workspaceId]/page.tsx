import{WorkspaceHome}from"@/app/components/workspaces/WorkspaceHome";export default async function Page({params}:{params:Promise<{workspaceId:string}>}){const{workspaceId}=await params;return <WorkspaceHome workspaceId={workspaceId}/>}

