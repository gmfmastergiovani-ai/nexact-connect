import type { Metadata } from "next";
import { ProjectHome } from "@/app/components/projects/ProjectHome";
import { ProjectAccessShell } from "@/app/components/projects/ProjectAccessShell";
import { ProjectActivityTimeline } from "@/app/components/activity/ProjectActivityTimeline";
import { TechnicalContextPanel } from "@/app/components/technical-context/TechnicalContextPanel";

export const metadata:Metadata={title:"Projeto"};
export default async function Page({params}:{params:Promise<{projectId:string}>}){const {projectId}=await params;return <><ProjectHome projectId={projectId}/><TechnicalContextPanel projectId={projectId}/><ProjectActivityTimeline projectId={projectId}/><ProjectAccessShell projectId={projectId}/></>;}
