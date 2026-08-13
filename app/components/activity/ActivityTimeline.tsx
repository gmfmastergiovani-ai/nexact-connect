"use client";
import Link from "next/link";
import { Activity,FileText,FolderKanban,MessageCircle,UsersRound } from "lucide-react";
import { useCallback,useEffect,useState } from "react";
import { api } from "@/app/lib/client-api";

export type ActivityView={id:string;actorName:string;eventType:string;category:"projects"|"files"|"people"|"communication";timestamp:string;summary:string;href:string;data:Record<string,string|number|boolean|null>};
type Response={data:{items:ActivityView[];nextCursor:string|null}};
const filters=[{id:"",label:"Tudo"},{id:"files",label:"Arquivos"},{id:"projects",label:"Projetos"},{id:"people",label:"Pessoas"},{id:"communication",label:"Comunicação"}] as const;
const icons={files:FileText,projects:FolderKanban,people:UsersRound,communication:MessageCircle};

export function ActivityTimeline({workspaceId,projectId,title="Atividade",initialItems=[]}:{workspaceId:string;projectId?:string;title?:string;initialItems?:ActivityView[]}){
  const[items,setItems]=useState(initialItems),[cursor,setCursor]=useState<string|null>(null),[filter,setFilter]=useState(""),[loading,setLoading]=useState(!initialItems.length),[error,setError]=useState("");
  const load=useCallback(async(reset:boolean,pageCursor?:string|null)=>{setLoading(true);setError("");try{const params=new URLSearchParams({workspaceId,limit:"12"});if(projectId)params.set("projectId",projectId);if(filter)params.set("category",filter);if(!reset&&pageCursor)params.set("cursor",pageCursor);const response=await api<Response>(`/api/v1/activity?${params}`);setItems(current=>reset?response.data.items:[...current,...response.data.items]);setCursor(response.data.nextCursor);}catch{setError("A timeline está temporariamente indisponível.");}finally{setLoading(false);}},[workspaceId,projectId,filter]);
  useEffect(()=>{const timer=window.setTimeout(()=>void load(true),0);return()=>window.clearTimeout(timer);},[load]);
  return <section className="activity-panel card" aria-labelledby={`activity-${projectId??workspaceId}`}>
    <header className="activity-panel-head"><div><span className="eyebrow">Histórico operacional</span><h2 id={`activity-${projectId??workspaceId}`}>{title}</h2></div><Activity size={20}/></header>
    <div className="activity-filters" role="group" aria-label="Filtrar timeline">{filters.map(item=><button key={item.id||"all"} type="button" aria-pressed={filter===item.id} className={filter===item.id?"active":""} onClick={()=>setFilter(item.id)}>{item.label}</button>)}</div>
    {error?<p className="localized-error" role="status">{error}</p>:items.length?<ol className="work-timeline">{items.map(item=>{const Icon=icons[item.category];return <li key={item.id}><span className="timeline-icon"><Icon size={15}/></span><div><Link href={item.href}>{item.summary}</Link><time dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short"})}</time></div></li>;})}</ol>:!loading?<div className="timeline-empty"><Activity size={25}/><strong>Nenhuma atividade relevante</strong><p>Eventos úteis do trabalho aparecerão aqui, sem expor conteúdo sensível.</p></div>:null}
    {loading?<div className="timeline-loading" aria-label="Carregando atividades"><span className="skeleton-line"/><span className="skeleton-line"/></div>:null}
    {cursor&&!loading?<button className="button secondary timeline-more" type="button" onClick={()=>void load(false,cursor)}>Carregar histórico anterior</button>:null}
  </section>;
}
