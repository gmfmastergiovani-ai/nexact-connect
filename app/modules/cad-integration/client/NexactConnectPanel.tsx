"use client";

import { useEffect, useState } from "react";
import type { CadClientConnectionState } from "../domain/cad-integration";
import type { CadProjectOption, CadWorkspaceOption, NexactCadConnectClient } from "./nexactcad-connect-client";

const STATUS:Record<CadClientConnectionState,string>={DISCONNECTED:"Desconectado",CONNECTING:"Conectando…",CONNECTED:"Conectado",DEGRADED:"Conexão instável",OFFLINE:"Offline",AUTH_REQUIRED:"Autenticação necessária"};

export function NexactConnectPanel({client,accountName,onLogin}:{client:NexactCadConnectClient;accountName?:string;onLogin:()=>void}){
  const [state,setState]=useState(client.currentState());const [workspaces,setWorkspaces]=useState<readonly CadWorkspaceOption[]>([]);const [projects,setProjects]=useState<readonly CadProjectOption[]>([]);const [workspaceId,setWorkspaceId]=useState("");const [projectId,setProjectId]=useState("");const [message,setMessage]=useState("");
  useEffect(()=>client.subscribe(setState),[client]);
  useEffect(()=>{if(state==="CONNECTED")void client.workspaces().then(setWorkspaces).catch(()=>setMessage("Não foi possível carregar os Workspaces."));},[client,state]);
  async function chooseWorkspace(value:string){setWorkspaceId(value);setProjectId("");setProjects([]);setMessage("");if(value)try{setProjects(await client.projects(value));}catch{setMessage("Workspace indisponível ou acesso revogado.");}}
  async function chooseProject(value:string){setProjectId(value);setMessage("");if(value)try{await client.selectProject(value);}catch{setProjectId("");setMessage("Project indisponível ou acesso revogado.");}}
  return <aside aria-labelledby="nexact-connect-title" aria-busy={state==="CONNECTING"}>
    <h2 id="nexact-connect-title">NEXACT Connect</h2>
    <p role="status" aria-live="polite">● {STATUS[state]}</p>
    <section><h3>Conta</h3>{accountName?<><p>{accountName}</p><button type="button" onClick={()=>void client.logout()}>Sair</button></>:<button type="button" onClick={onLogin}>Entrar com NEXACT ID</button>}</section>
    <label>Workspace<select value={workspaceId} disabled={state!=="CONNECTED"} onChange={event=>void chooseWorkspace(event.target.value)}><option value="">Selecionar…</option>{workspaces.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label>Project<select value={projectId} disabled={state!=="CONNECTED"||!workspaceId} onChange={event=>void chooseProject(event.target.value)}><option value="">Selecionar…</option>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    {message?<p role="alert">{message}</p>:null}
    {state==="OFFLINE"?<p>O trabalho CAD local permanece disponível. Reconecte para revalidar o contexto remoto.</p>:null}
  </aside>;
}
