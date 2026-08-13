"use client";
import Link from "next/link";
import { ArrowRight,Bell,Cloud,FolderKanban,MessageCircle,Plus,Search,UsersRound } from "lucide-react";
import { useEffect,useState } from "react";
import { api } from "@/app/lib/client-api";
import { ActivityTimeline,type ActivityView } from "../activity/ActivityTimeline";

type Section<T>={status:"ready"|"unavailable";data:T|null};
type Project={id:string;name:string;description:string;status:string;updatedAt:string;accessedAt?:string};
type FileItem={id:string;name:string;extension:string;updatedAt:string;projectId:string};
type Conversation={id:string;projectId:string;projectName:string;lastMessageAt:string|null};
type Notification={id:string;title:string;summary:string;href:string;createdAt:string;readAt:string|null};
type Center={workspace:{id:string;name:string;role:string};projects:Section<{recent:Project[];active:Project[]}>;files:Section<FileItem[]>;conversations:Section<Conversation[]>;activity:Section<{items:ActivityView[];nextCursor:string|null}>;notifications:Section<Notification[]>;performanceMs:number};
const Empty=({children}:{children:string})=><p className="work-empty">{children}</p>;
const ErrorCard=()=> <p className="localized-error">Esta área não pôde ser atualizada. As demais continuam disponíveis.</p>;

export function Dashboard(){
  const[data,setData]=useState<Center|null>(null),[error,setError]=useState("");
  useEffect(()=>{api<{data:Center}>("/api/v1/work-center").then(r=>setData(r.data)).catch(()=>setError("Não foi possível carregar sua Central de Trabalho."));},[]);
  if(error)return <section className="card empty"><FolderKanban size={30}/><h1>Central temporariamente indisponível</h1><p>{error}</p></section>;
  if(!data)return <section className="work-center-loading" aria-label="Carregando Central de Trabalho"><span className="skeleton-line"/><span className="skeleton-line"/><span className="skeleton-line"/></section>;
  const recent=data.projects.data?.recent??[],active=data.projects.data?.active??[],files=data.files.data??[],conversations=data.conversations.data??[],notifications=data.notifications.data??[];
  return <div className="work-center">
    <section className="work-center-hero"><div><span className="eyebrow">Central de Trabalho · {data.workspace.name}</span><h1>Continue de onde parou.</h1><p>Projetos, arquivos, conversas e decisões reunidos no contexto certo — sem transformar navegação em vigilância.</p></div><div className="work-center-actions"><Link className="button primary" href="/projects"><Plus size={16}/>Novo Projeto</Link><Link className="button secondary" href="/cloud"><Cloud size={16}/>Abrir arquivos</Link><Link className="button secondary" href="/conversations"><MessageCircle size={16}/>Conversas</Link><button className="button secondary" type="button" onClick={()=>document.querySelector<HTMLInputElement>(".global-search input")?.focus()}><Search size={16}/>Pesquisar</button></div></section>
    <section className="work-center-summary" aria-label="Resumo do Workspace"><article><FolderKanban size={18}/><strong>{active.length}</strong><span>Projetos ativos</span></article><article><Cloud size={18}/><strong>{files.length}</strong><span>Arquivos recentes</span></article><article><MessageCircle size={18}/><strong>{conversations.length}</strong><span>Conversas de Projetos</span></article><article><Bell size={18}/><strong>{notifications.filter(item=>!item.readAt).length}</strong><span>Notificações recentes</span></article></section>
    <div className="work-center-grid">
      <section className="work-section"><header><div><span className="eyebrow">Navegação recente</span><h2>Projetos recentes</h2></div><Link href="/projects">Ver todos <ArrowRight size={13}/></Link></header>{data.projects.status==="unavailable"?<ErrorCard/>:recent.length?<div className="recent-project-list">{recent.map(project=><Link href={`/projects/${project.id}`} key={project.id}><span className="project-symbol"><FolderKanban size={18}/></span><span><strong>{project.name}</strong><small>Aberto {new Date(project.accessedAt??project.updatedAt).toLocaleDateString("pt-BR")}</small></span><ArrowRight size={14}/></Link>)}</div>:<Empty>Abra um Projeto para encontrá-lo rapidamente aqui.</Empty>}</section>
      <section className="work-section"><header><div><span className="eyebrow">Em andamento</span><h2>Projetos ativos</h2></div><UsersRound size={18}/></header>{active.length?<ul className="work-list">{active.map(project=><li key={project.id}><Link href={`/projects/${project.id}`}><strong>{project.name}</strong><span>{project.status.replaceAll("_"," ")} · atualizado {new Date(project.updatedAt).toLocaleDateString("pt-BR")}</span></Link></li>)}</ul>:<Empty>Nenhum Projeto ativo neste Workspace.</Empty>}</section>
      <section className="work-section"><header><div><span className="eyebrow">NEXACT Cloud</span><h2>Arquivos recentes</h2></div><Link href="/cloud">Abrir Cloud</Link></header>{data.files.status==="unavailable"?<ErrorCard/>:files.length?<ul className="work-list">{files.map(file=><li key={file.id}><Link href={`/cloud?file=${file.id}&projectId=${file.projectId}`}><strong>{file.name}</strong><span>{file.extension.toUpperCase()} · {new Date(file.updatedAt).toLocaleString("pt-BR")}</span></Link></li>)}</ul>:<Empty>Nenhum arquivo autorizado neste Workspace.</Empty>}</section>
      <section className="work-section"><header><div><span className="eyebrow">Comunicação</span><h2>Conversas recentes</h2></div><Link href="/conversations">Abrir conversas</Link></header>{data.conversations.status==="unavailable"?<ErrorCard/>:conversations.length?<ul className="work-list">{conversations.map(item=><li key={item.id}><Link href={`/conversations?context=${item.id}&projectId=${item.projectId}`}><strong>{item.projectName}</strong><span>{item.lastMessageAt?`Última atualização ${new Date(item.lastMessageAt).toLocaleString("pt-BR")}`:"Conversa pronta para começar"}</span></Link></li>)}</ul>:<Empty>Nenhuma conversa de Projeto recente.</Empty>}</section>
    </div>
    <div className="work-center-bottom">{data.activity.status==="ready"?<ActivityTimeline workspaceId={data.workspace.id} title="Atividade do Workspace" initialItems={data.activity.data?.items??[]}/>:<section className="card"><ErrorCard/></section>}<section className="activity-panel card"><header className="activity-panel-head"><div><span className="eyebrow">Atenção e entrega</span><h2>Notificações</h2></div><Bell size={20}/></header>{data.notifications.status==="unavailable"?<ErrorCard/>:notifications.length?<ul className="work-list notification-summary">{notifications.map(item=><li key={item.id} className={item.readAt?"":"unread"}><Link href={item.href}><strong>{item.title}</strong><span>{item.summary}</span></Link></li>)}</ul>:<Empty>Você está em dia.</Empty>}<Link className="button secondary" href="/settings">Preferências de notificação</Link></section></div>
    <small className="work-center-metric">Central consolidada em {data.performanceMs} ms</small>
  </div>;
}
