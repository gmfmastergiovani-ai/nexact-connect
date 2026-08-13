import type { Metadata } from "next";
import { ProjectHome } from "@/app/components/projects/ProjectHome";

export const metadata:Metadata={title:"Projeto"};
export default async function Page({params}:{params:Promise<{projectId:string}>}){const {projectId}=await params;return <ProjectHome projectId={projectId}/>;}
