"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, Edit3, MessageCircle, Plus, Reply, Search, Send, Trash2, X } from "lucide-react";
import { api } from "@/app/lib/client-api";
import { Button } from "../ui/Button";
import { CONVERSATION_SYNC_INTERVAL_MS } from "@/app/modules/conversations/realtime/adaptive-sync";

type Conversation = { id:string; participant:{id:string;name:string;email:string;avatarUrl:string|null;presence:string}; lastMessage:string|null;lastMessageAt:string|null;unreadCount:number };
type Message = { id:string;conversationId:string;senderUserId:string;senderName:string;body:string;replyToMessageId:string|null;version:number;editedAt:string|null;deletedAt:string|null;createdAt:string;readAt:string|null };
type User = { id:string;name:string;email:string;avatarUrl:string|null;presence:string };

export function ConversationsPage() {
  const [currentUserId,setCurrentUserId]=useState(""); const [conversations,setConversations]=useState<Conversation[]>([]);
  const [selectedId,setSelectedId]=useState<string|null>(null); const [messages,setMessages]=useState<Message[]>([]);
  const [composer,setComposer]=useState(""); const [query,setQuery]=useState(""); const [typing,setTyping]=useState<string[]>([]);
  const [newOpen,setNewOpen]=useState(false); const [contacts,setContacts]=useState<User[]>([]); const [contactQuery,setContactQuery]=useState("");
  const [replyTo,setReplyTo]=useState<Message|null>(null); const [editing,setEditing]=useState<Message|null>(null); const [busy,setBusy]=useState(false);
  const endRef=useRef<HTMLDivElement>(null); const typingTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  const loadList=useCallback(async()=>{ const result=await api<{data:{conversations:Conversation[]}}>("/api/v1/conversations"); setConversations(result.data.conversations); setSelectedId((value)=>value ?? result.data.conversations[0]?.id ?? null); },[]);
  const loadMessages=useCallback(async(conversationId:string)=>{ const result=await api<{data:{messages:Message[];typing:{name:string}[]}}>(`/api/v1/conversations/${conversationId}/messages`); setMessages(result.data.messages); setTyping(result.data.typing.map((item)=>item.name)); const last=result.data.messages.at(-1); if(last) void api(`/api/v1/conversations/${conversationId}/read`,{method:"POST",body:JSON.stringify({messageId:last.id})}); },[]);
  useEffect(()=>{ void (async()=>{ const session=await api<{data:{session:{userId:string}}}>("/api/v1/auth/session"); setCurrentUserId(session.data.session.userId); await loadList(); })(); },[loadList]);
  useEffect(()=>{ if(!selectedId)return; const initial=setTimeout(()=>void loadMessages(selectedId),0); const interval=setInterval(()=>{void loadMessages(selectedId);void loadList();},CONVERSATION_SYNC_INTERVAL_MS); return()=>{clearTimeout(initial);clearInterval(interval);}; },[selectedId,loadMessages,loadList]);
  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[messages.length]);
  useEffect(()=>{ if(!newOpen)return; const timer=setTimeout(()=>{void api<{data:{users:User[]}}>(`/api/v1/users?query=${encodeURIComponent(contactQuery)}`).then((r)=>setContacts(r.data.users));},200); return()=>clearTimeout(timer); },[newOpen,contactQuery]);

  const selected=conversations.find((item)=>item.id===selectedId);
  const filtered=useMemo(()=>conversations.filter((item)=>`${item.participant.name} ${item.lastMessage??""}`.toLowerCase().includes(query.toLowerCase())),[conversations,query]);
  async function startConversation(userId:string){ const result=await api<{data:{conversationId:string}}>("/api/v1/conversations",{method:"POST",body:JSON.stringify({participantUserId:userId})}); setNewOpen(false); await loadList(); setSelectedId(result.data.conversationId); }
  async function submit(){ if(!selectedId||!composer.trim()||busy)return; setBusy(true); try { if(editing){ await api(`/api/v1/messages/${editing.id}`,{method:"PATCH",body:JSON.stringify({body:composer})}); } else { await api(`/api/v1/conversations/${selectedId}/messages`,{method:"POST",body:JSON.stringify({body:composer,replyToMessageId:replyTo?.id})}); } setComposer("");setReplyTo(null);setEditing(null); await loadMessages(selectedId); await loadList(); } finally {setBusy(false);} }
  function onComposer(value:string){ setComposer(value); if(!selectedId)return; void api(`/api/v1/conversations/${selectedId}/typing`,{method:"POST",body:JSON.stringify({active:true})}); if(typingTimer.current)clearTimeout(typingTimer.current); typingTimer.current=setTimeout(()=>void api(`/api/v1/conversations/${selectedId}/typing`,{method:"POST",body:JSON.stringify({active:false})}),1400); }
  async function remove(message:Message){ if(!confirm("Remover esta mensagem?"))return; await api(`/api/v1/messages/${message.id}`,{method:"DELETE"}); if(selectedId)await loadMessages(selectedId); }

  return <div className="conversation-page">
    <header className="page-heading"><div><span className="eyebrow">Comunicação profissional</span><h1>Conversas privadas</h1><p>Mensagens diretas, persistidas e protegidas pela sua identidade NEXACT.</p></div><Button onClick={()=>setNewOpen(true)}><Plus size={17}/> Nova conversa</Button></header>
    <section className="conversation-layout card">
      <aside className="conversation-list-panel"><label className="conversation-search"><Search size={16}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Buscar conversas"/></label><div className="conversation-list">
        {filtered.map((item)=><button key={item.id} className={`conversation-item ${selectedId===item.id?"active":""}`} onClick={()=>setSelectedId(item.id)}><span className="avatar">{item.participant.name.split(" ").map((v)=>v[0]).join("").slice(0,2)}</span><span className="conversation-copy"><strong>{item.participant.name}</strong><span>{item.lastMessage??"Comece a conversa"}</span></span><span className="conversation-meta"><i className={`presence ${item.participant.presence}`}/>{item.unreadCount>0&&<b>{item.unreadCount}</b>}</span></button>)}
        {!filtered.length&&<div className="conversation-empty"><MessageCircle size={28}/><p>Nenhuma conversa encontrada.</p></div>}
      </div></aside>
      <div className="message-panel">{selected?<><header className="message-header"><span className="avatar">{selected.participant.name.split(" ").map((v)=>v[0]).join("").slice(0,2)}</span><div><strong>{selected.participant.name}</strong><span><i className={`presence ${selected.participant.presence}`}/> {selected.participant.presence==="online"?"Online":"Offline"}</span></div><button className="icon-button" aria-label="Buscar nesta conversa"><Search size={17}/></button></header>
        <div className="message-stream">{messages.map((message)=><article key={message.id} className={`message ${message.senderUserId===currentUserId?"mine":""}`}><div className="message-bubble">{message.replyToMessageId&&<small className="reply-label">Resposta a uma mensagem</small>}<p>{message.body}</p><footer><time>{new Date(message.createdAt).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</time>{message.editedAt&&<span>editada</span>}{message.senderUserId===currentUserId&&<CheckCheck size={13} className={message.readAt?"read":""}/>}</footer></div>{!message.deletedAt&&<div className="message-actions"><button onClick={()=>setReplyTo(message)} aria-label="Responder"><Reply size={14}/></button>{message.senderUserId===currentUserId&&<><button onClick={()=>{setEditing(message);setComposer(message.body)}} aria-label="Editar"><Edit3 size={14}/></button><button onClick={()=>void remove(message)} aria-label="Remover"><Trash2 size={14}/></button></>}</div>}</article>)}<div ref={endRef}/></div>
        <div className="typing-line">{typing.length?`${typing.join(", ")} está digitando…`:" "}</div>{(replyTo||editing)&&<div className="composer-context"><div><strong>{editing?"Editando mensagem":`Respondendo a ${replyTo?.senderName}`}</strong><span>{editing?.body??replyTo?.body}</span></div><button onClick={()=>{setReplyTo(null);setEditing(null);setComposer("")}}><X size={16}/></button></div>}
        <form className="composer" onSubmit={(e)=>{e.preventDefault();void submit()}}><textarea value={composer} onChange={(e)=>onComposer(e.target.value)} onKeyDown={(e)=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void submit()}}} placeholder="Escreva uma mensagem" aria-label="Mensagem"/><Button type="submit" disabled={busy||!composer.trim()}><Send size={17}/><span>Enviar</span></Button></form>
      </>:<div className="conversation-empty large"><MessageCircle size={42}/><h2>Suas conversas começam aqui</h2><p>Escolha uma conversa ou encontre uma pessoa da plataforma.</p><Button onClick={()=>setNewOpen(true)}><Plus size={17}/> Nova conversa</Button></div>}</div>
    </section>
    {newOpen&&<div className="modal-backdrop" onMouseDown={()=>setNewOpen(false)}><div className="modal contact-modal" onMouseDown={(e)=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NEXACT ID</span><h2>Iniciar conversa</h2></div><button className="icon-button" onClick={()=>setNewOpen(false)}><X size={18}/></button></div><label className="conversation-search"><Search size={16}/><input autoFocus value={contactQuery} onChange={(e)=>setContactQuery(e.target.value)} placeholder="Buscar por nome ou e-mail"/></label><div className="contact-results">{contacts.map((user)=><button key={user.id} onClick={()=>void startConversation(user.id)}><span className="avatar">{user.name.split(" ").map((v)=>v[0]).join("").slice(0,2)}</span><span><strong>{user.name}</strong><small>{user.email}</small></span><i className={`presence ${user.presence}`}/></button>)}</div></div></div>}
  </div>;
}
