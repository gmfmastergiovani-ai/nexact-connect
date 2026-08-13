import type { Metadata } from "next";
import { ProjectHome } from "@/app/components/projects/ProjectHome";
import { ProjectAccessShell } from "@/app/components/projects/ProjectAccessShell";

export const metadata:Metadata={title:"Projeto"};
export default async function Page({params}:{params:Promise<{projectId:string}>}){const {projectId}=await params;return <><ProjectHome projectId={projectId}/><ProjectAccessShell projectId={projectId}/></>;}
