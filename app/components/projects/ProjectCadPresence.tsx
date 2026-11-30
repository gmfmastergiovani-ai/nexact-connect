"use client";
import { useEffect,useState } from "react";
import { api } from "@/app/lib/client-api";

type Collaborator={userId:string;displayName:string;sourceLabel:string;status:"ACTIVE_IN_PROJECT";isCurrentUser:boolean};
export function ProjectCadPresence({projectId}:{projectId:string}){
  const [people,setPeople]=useState<Collaborator[]>([]),[available,setAvailable]=useState(true);
  useEffect(()=>{let active=true;const load=()=>api<{data:{collaborators:Collaborator[]}}>(`/api/v1/projects/${projectId}/cad-presence`).then(response=>{if(active){setPeople(response.data.collaborators.filter(person=>!person.isCurrentUser));setAvailable(true);}}).catch(()=>{if(active)setAvailable(false);});void load();const timer=setInterval(()=>void load(),30_000);return()=>{active=false;clearInterval(timer);};},[projectId]);
  return <article className="card" aria-labelledby="project-cad-presence-title"><h2 id="project-cad-presence-title">Colaboradores ativos</h2>{!available?<p>Presença indisponível ou acesso revogado.</p>:people.length?<ul>{people.map(person=><li key={person.userId}><strong>{person.displayName}</strong> <small>{person.sourceLabel} · ativo no Project</small></li>)}</ul>:<p>Nenhum outro participante está conectado pelo NexactCAD agora.</p>}<small>Presença é um sinal colaborativo temporário; não representa produtividade ou jornada de trabalho.</small></article>;
}
