"use client";

import { Download, File, FileArchive, FileImage, FileText, FolderKanban, MessageCircle, Search, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "@/app/components/ui/Button";

type ContextType = "project"|"conversation"|"group";
type Context = { type:ContextType;id:string;label:string };
type FileView = { id:string;ownerUserId:string;ownerName:string;displayName:string;mimeType:string;extension:string;sizeBytes:number;checksumSha256:string;contextType:ContextType;contextId:string;createdAt:string };

const size = (bytes:number) => bytes<1024?`${bytes} B`:bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`;
const icon = (item:FileView) => item.mimeType.startsWith("image/")?FileImage:item.extension==="pdf"||item.mimeType.startsWith("text/")?FileText:["docx","xlsx","pptx"].includes(item.extension)?FileArchive:File;

export function FilesPage(){
  const [files,setFiles]=useState<FileView[]>([]);
  const [contexts,setContexts]=useState<Context[]>([]);
  const [currentUserId,setCurrentUserId]=useState("");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<"all"|ContextType>("all");
  const [uploadOpen,setUploadOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  const loadFiles=useCallback(async()=>{const result=await api<{data:{files:FileView[]}}>("/api/v1/files");setFiles(result.data.files);},[]);
  useEffect(()=>{void (async()=>{try{const [session,projects,conversations,groups]=await Promise.all([
    api<{data:{session:{userId:string}}}>("/api/v1/auth/session"),
    api<{data:{items:{id:string;name:string}[]}}>("/api/v1/projects?limit=100"),
    api<{data:{conversations:{id:string;participant:{name:string}}[]}}>("/api/v1/conversations"),
    api<{data:{groups:{id:string;name:string}[]}}>("/api/v1/groups"),
  ]);setCurrentUserId(session.data.session.userId);setContexts([
    ...projects.data.items.map((item)=>({type:"project" as const,id:item.id,label:`Projeto · ${item.name}`})),
    ...groups.data.groups.map((item)=>({type:"group" as const,id:item.id,label:`Grupo · ${item.name}`})),
    ...conversations.data.conversations.map((item)=>({type:"conversation" as const,id:item.id,label:`Conversa · ${item.participant.name}`})),
  ]);await loadFiles();}catch(caught){setError(caught instanceof Error?caught.message:"Falha ao carregar arquivos");}})();},[loadFiles]);

  const visible=useMemo(()=>files.filter((item)=>(filter==="all"||item.contextType===filter)&&item.displayName.toLowerCase().includes(query.toLowerCase())),[files,filter,query]);
  const contextLabel=(item:FileView)=>contexts.find((context)=>context.type===item.contextType&&context.id===item.contextId)?.label??item.contextType;

  async function uploadFile(form:FormData){setBusy(true);setError("");try{const raw=String(form.get("context")??"");const separator=raw.indexOf(":");if(separator<1)throw new Error("Selecione um contexto autorizado");form.set("contextType",raw.slice(0,separator));form.set("contextId",raw.slice(separator+1));form.delete("context");await api("/api/v1/files",{method:"POST",body:form});setUploadOpen(false);await loadFiles();}catch(caught){setError(caught instanceof Error?caught.message:"Falha no upload");}finally{setBusy(false);}}
  async function remove(id:string){if(!confirm("Remover este arquivo? O vínculo será excluído e a ação ficará auditada."))return;await api(`/api/v1/files/${id}`,{method:"DELETE"});await loadFiles();}

  return <div className="files-page"><header className="page-heading"><div><span className="eyebrow">Conteúdo protegido</span><h1>Arquivos</h1><p>Compartilhe documentos em projetos, grupos e conversas sem perder contexto, autorização ou rastreabilidade.</p></div><Button className="primary" onClick={()=>setUploadOpen(true)} disabled={contexts.length===0}><Upload size={17}/> Enviar arquivo</Button></header>
    {error&&<div className="file-error" role="alert">{error}</div>}
    <section className="file-security card"><ShieldCheck size={20}/><div><strong>Storage privado e acesso contextual</strong><span>Downloads exigem sessão e participação ativa. Arquivos são validados por extensão, MIME, assinatura e SHA-256.</span></div></section>
    <div className="file-toolbar"><label className="file-search"><Search size={16}/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Buscar por nome"/></label><div className="filter-tabs">{(["all","project","group","conversation"] as const).map((value)=><button key={value} className={`filter-tab ${filter===value?"active":""}`} onClick={()=>setFilter(value)}>{value==="all"?"Todos":value==="project"?"Projetos":value==="group"?"Grupos":"Conversas"}</button>)}</div></div>
    <section className="file-grid">{visible.map((item)=>{const Icon=icon(item);return <article className="file-card card" key={item.id}><div className="file-card-top"><span className="file-type"><Icon size={22}/></span><span className="badge">.{item.extension}</span></div><h2 title={item.displayName}>{item.displayName}</h2><p>{contextLabel(item)}</p><dl><div><dt>Tamanho</dt><dd>{size(item.sizeBytes)}</dd></div><div><dt>Enviado por</dt><dd>{item.ownerName}</dd></div><div><dt>Integridade</dt><dd title={item.checksumSha256}>{item.checksumSha256.slice(0,12)}…</dd></div></dl><footer><time>{new Date(item.createdAt).toLocaleDateString("pt-BR")}</time><div><a className="icon-button" href={`/api/v1/files/${item.id}/content`} aria-label={`Baixar ${item.displayName}`} download><Download size={16}/></a>{item.ownerUserId===currentUserId&&<button className="icon-button danger-icon" onClick={()=>void remove(item.id)} aria-label={`Remover ${item.displayName}`}><Trash2 size={15}/></button>}</div></footer></article>})}{visible.length===0&&<div className="file-empty card"><FolderKanban size={38}/><h2>Nenhum arquivo neste recorte</h2><p>Escolha um contexto autorizado e envie o primeiro documento.</p></div>}</section>
    {uploadOpen&&<div className="modal-backdrop" onMouseDown={()=>setUploadOpen(false)}><form className="modal" onMouseDown={(event)=>event.stopPropagation()} action={(form)=>void uploadFile(form)}><div className="modal-head"><div><span className="eyebrow">Novo conteúdo</span><h2>Enviar arquivo</h2></div><button type="button" className="icon-button" onClick={()=>setUploadOpen(false)}><X size={18}/></button></div><div className="file-upload-zone"><Upload size={28}/><label><span>Selecione um arquivo de até 20 MB</span><input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.docx,.xlsx,.pptx"/></label><small>PDF, imagens, texto, CSV e documentos Office. O conteúdo será baixado como anexo, sem execução inline.</small></div><label className="field full"><span>Contexto autorizado</span><select name="context" required defaultValue=""><option value="" disabled>Selecione projeto, grupo ou conversa</option>{contexts.map((context)=><option key={`${context.type}:${context.id}`} value={`${context.type}:${context.id}`}>{context.label}</option>)}</select></label><div className="file-context-help"><MessageCircle size={15}/><span>O arquivo só ficará visível para participantes ativos do contexto escolhido.</span></div><div className="form-actions"><Button className="primary" type="submit" disabled={busy}>{busy?"Enviando…":"Validar e enviar"}</Button></div></form></div>}
  </div>;
}
