"use client";
import { useEffect,useState } from "react";
import { api } from "@/app/lib/client-api";
import { ActivityTimeline } from "./ActivityTimeline";
export function ProjectActivityTimeline({projectId}:{projectId:string}){const[workspaceId,setWorkspaceId]=useState("");useEffect(()=>{api<{data:{workspaceId:string}}>(`/api/v1/projects/${projectId}/context`).then(r=>setWorkspaceId(r.data.workspaceId)).catch(()=>undefined);},[projectId]);return workspaceId?<ActivityTimeline workspaceId={workspaceId} projectId={projectId} title="Histórico do Projeto"/>:null;}
