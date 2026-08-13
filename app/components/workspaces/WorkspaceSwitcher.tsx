"use client";

import Link from "next/link";
import { Check, ChevronDown, LayoutGrid, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/app/lib/client-api";
import type { WorkspaceResponse, WorkspaceSummary, WorkspacesResponse } from "./workspace-types";

export function WorkspaceSwitcher(){
  const [items,setItems]=useState<WorkspaceSummary[]>([]);const [activeId,setActiveId]=useState("");const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);const router=useRouter();
  useEffect(()=>{api<WorkspacesResponse>("/api/v1/workspaces?limit=30").then(({data})=>{setItems(data.items);setActiveId(data.activeWorkspaceId);}).catch(()=>undefined);},[]);
  useEffect(()=>{function close(event:MouseEvent){if(!root.current?.contains(event.target as Node))setOpen(false);}document.addEventListener("mousedown",close);return()=>document.removeEventListener("mousedown",close);},[]);
  const active=items.find(item=>item.id===activeId)??items[0];
  async function select(workspace:WorkspaceSummary){if(workspace.id!==activeId){await api<WorkspaceResponse>("/api/v1/workspaces/active",{method:"PUT",body:JSON.stringify({workspaceId:workspace.id})});setActiveId(workspace.id);window.dispatchEvent(new CustomEvent("nexact:workspace-selected",{detail:{workspaceId:workspace.id}}));}setOpen(false);router.push(`/workspaces/${workspace.id}`);}
  return <div className="workspace-switcher" ref={root}><button className="workspace-switch" type="button" aria-label="Selecionar workspace" aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen(value=>!value)}><LayoutGrid size={17}/><div><strong>{active?.name??"Carregando workspace…"}</strong><small>{!active?"Contexto protegido":active.type==="personal"?"Ambiente pessoal":active.type==="team"?"Ambiente de equipe":"Ambiente organizacional"}</small></div><ChevronDown size={15}/></button>{open?<div className="workspace-menu" role="menu" aria-label="Workspaces acessíveis">{items.map(workspace=><button key={workspace.id} type="button" role="menuitem" onClick={()=>void select(workspace)}><span className="workspace-menu-avatar">{workspace.name.slice(0,2).toUpperCase()}</span><span><strong>{workspace.name}</strong><small>{workspace.status==="active"?"Ativo":"Arquivado"} · {workspace.membership.role}</small></span>{workspace.id===activeId?<Check size={16}/>:null}</button>)}<Link href="/workspaces" role="menuitem" onClick={()=>setOpen(false)}><Plus size={16}/><span><strong>Gerenciar Workspaces</strong><small>Criar ou configurar ambientes</small></span></Link></div>:null}</div>;
}
