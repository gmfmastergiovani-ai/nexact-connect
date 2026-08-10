"use client";
import Link from "next/link";
import { Bell,CheckCheck,ChevronRight,Inbox,Settings2,X } from "lucide-react";
import { useCallback,useEffect,useState } from "react";
import { api } from "@/app/lib/client-api";
import type { NotificationPreferences,NotificationView } from "@/app/modules/notifications/domain/notification";

type ListResponse={data:{items:NotificationView[];nextCursor:string|null;unreadCount:number}};
type PreferencesResponse={data:{preferences:NotificationPreferences}};
const labels:Record<keyof Pick<NotificationPreferences,"messages"|"groups"|"mentions"|"files"|"invitations"|"administrative">,string>={messages:"Mensagens",groups:"Grupos",mentions:"Menções",files:"Arquivos",invitations:"Convites",administrative:"Administrativas"};

export function NotificationCenter(){
  const [open,setOpen]=useState(false),[settings,setSettings]=useState(false),[items,setItems]=useState<NotificationView[]>([]),[unread,setUnread]=useState(0),[cursor,setCursor]=useState<string|null>(null),[preferences,setPreferences]=useState<NotificationPreferences|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState("");
  const load=useCallback(async(reset=true)=>{setLoading(true);setError("");try{const suffix=reset?"":"?cursor="+encodeURIComponent(cursor??"");const {data}=await api<ListResponse>(`/api/v1/notifications${suffix}`);setItems(current=>reset?data.items:[...current,...data.items]);setCursor(data.nextCursor);setUnread(data.unreadCount);}catch(e){setError(e instanceof Error?e.message:"Falha ao carregar notificações");}finally{setLoading(false);}},[cursor]);
  useEffect(()=>{const initial=window.setTimeout(()=>void load(),0);const onFocus=()=>void load();window.addEventListener("focus",onFocus);const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load();},60_000);return()=>{window.clearTimeout(initial);window.removeEventListener("focus",onFocus);window.clearInterval(timer);};},[]);// eslint-disable-line react-hooks/exhaustive-deps
  async function read(notification:NotificationView){if(!notification.readAt){await api(`/api/v1/notifications/${notification.id}/read`,{method:"PATCH"});setItems(current=>current.map(item=>item.id===notification.id?{...item,state:"read",readAt:new Date().toISOString()}:item));setUnread(value=>Math.max(0,value-1));}setOpen(false);}
  async function readAll(){await api("/api/v1/notifications/read-all",{method:"POST"});setItems(current=>current.map(item=>({...item,state:"read",readAt:item.readAt??new Date().toISOString()})));setUnread(0);}
  async function openSettings(){setSettings(true);if(!preferences){const {data}=await api<PreferencesResponse>("/api/v1/me/notification-preferences");setPreferences(data.preferences);}}
  async function toggle(key:keyof NotificationPreferences){if(!preferences)return;const next={...preferences,[key]:!preferences[key]};setPreferences(next);await api<PreferencesResponse>("/api/v1/me/notification-preferences",{method:"PUT",body:JSON.stringify({[key]:next[key]})});}
  return <div className="notification-root">
    <button className="icon-button" type="button" aria-label={`Notificações${unread?`, ${unread} não lidas`:""}`} aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Bell size={18}/>{unread>0&&<span className="notification-badge">{unread>99?"99+":unread}</span>}</button>
    {open&&<><button className="notification-scrim" aria-label="Fechar notificações" onClick={()=>setOpen(false)}/><section className="notification-panel" aria-label="Central de Notificações">
      <header><div><span>Central</span><h2>Notificações</h2></div><div><button className="icon-button" aria-label="Preferências" onClick={()=>void openSettings()}><Settings2 size={17}/></button><button className="icon-button" aria-label="Fechar" onClick={()=>setOpen(false)}><X size={18}/></button></div></header>
      {settings&&preferences?<div className="notification-settings"><div><strong>Preferências internas</strong><button onClick={()=>setSettings(false)}>Voltar</button></div>{(Object.keys(labels) as (keyof typeof labels)[]).map(key=><label key={key}><span>{labels[key]}</span><input type="checkbox" checked={preferences[key]} onChange={()=>void toggle(key)}/></label>)}<small>Push, e-mail, desktop e mobile permanecem preparados, mas desativados nesta fase.</small></div>:<>
      <div className="notification-tools"><span>{unread} não lida{unread===1?"":"s"}</span><button disabled={!unread} onClick={()=>void readAll()}><CheckCheck size={15}/> Marcar todas como lidas</button></div>
      <div className="notification-list">{loading&&!items.length&&<p className="notification-state">Carregando…</p>}{error&&<p className="notification-error">{error}</p>}{!loading&&!error&&!items.length&&<div className="notification-empty"><Inbox size={30}/><strong>Tudo em dia</strong><span>Novas atividades aparecerão aqui.</span></div>}{items.map(item=><Link key={item.id} href={item.href??"#"} onClick={()=>void read(item)} className={`notification-item ${item.readAt?"":"unread"}`}><span className="notification-marker"/><span><strong>{item.title}</strong><small>{item.summary}</small><time>{new Date(item.createdAt).toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})}</time></span><ChevronRight size={16}/></Link>)}{cursor&&<button className="notification-more" disabled={loading} onClick={()=>void load(false)}>Carregar anteriores</button>}</div></>}
    </section></>}
  </div>;
}
