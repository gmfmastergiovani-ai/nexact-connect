"use client";

import { Crown, MessageCircle, Plus, Search, Send, Settings2, Shield, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/app/lib/client-api";
import { GroupRealtimeTransport } from "@/app/modules/groups/realtime/group-sync";
import { Button } from "@/app/components/ui/Button";

type Role = "owner" | "administrator" | "moderator" | "member" | "guest";
type Group = { id:string;conversationId:string;name:string;description:string;imageUrl:string|null;category:string;privacy:string;role:Role;memberCount:number;lastMessageAt:string|null;createdAt:string };
type Member = { userId:string;displayName:string;email:string;avatarUrl:string|null;role:Role;joinedAt:string };
type GroupDetail = Group & { members:Member[];history:{action:string;targetUserId:string|null;occurredAt:string}[] };
type Message = { id:string;senderUserId:string;senderName:string;body:string;createdAt:string;deletedAt:string|null };
type User = { id:string;name:string;email:string;presence:string };
type Invitation = { id:string;groupId:string;groupName:string;role:Role;expiresAt:string;invitedBy:string };

const roleLabel: Record<Role,string> = { owner:"Proprietário",administrator:"Administrador",moderator:"Moderador",member:"Membro",guest:"Convidado" };

export function GroupsPage() {
  const [currentUserId,setCurrentUserId]=useState("");
  const [groups,setGroups]=useState<Group[]>([]);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [detail,setDetail]=useState<GroupDetail|null>(null);
  const [messages,setMessages]=useState<Message[]>([]);
  const [invitations,setInvitations]=useState<Invitation[]>([]);
  const [composer,setComposer]=useState("");
  const [createOpen,setCreateOpen]=useState(false);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [contacts,setContacts]=useState<User[]>([]);
  const [contactQuery,setContactQuery]=useState("");
  const [busy,setBusy]=useState(false);
  const endRef=useRef<HTMLDivElement>(null);

  const loadGroups=useCallback(async()=>{
    const result=await api<{data:{groups:Group[]}}>("/api/v1/groups");
    setGroups(result.data.groups);
    setSelectedId((value)=>value ?? result.data.groups[0]?.id ?? null);
  },[]);
  const loadInvitations=useCallback(async()=>{
    const result=await api<{data:{invitations:Invitation[]}}>("/api/v1/groups/invitations");
    setInvitations(result.data.invitations);
  },[]);
  const loadGroup=useCallback(async(groupId:string)=>{
    const groupResult=await api<{data:{group:GroupDetail}}>(`/api/v1/groups/${groupId}`);
    const messageResult=await api<{data:{messages:Message[]}}>(`/api/v1/conversations/${groupResult.data.group.conversationId}/messages`);
    setDetail(groupResult.data.group); setMessages(messageResult.data.messages);
  },[]);

  useEffect(()=>{void (async()=>{const session=await api<{data:{session:{userId:string}}}>("/api/v1/auth/session");setCurrentUserId(session.data.session.userId);await Promise.all([loadGroups(),loadInvitations()]);})();},[loadGroups,loadInvitations]);
  useEffect(()=>{if(!selectedId){queueMicrotask(()=>{setDetail(null);setMessages([]);});return;} queueMicrotask(()=>void loadGroup(selectedId));const transport=new GroupRealtimeTransport(2_000);return transport.start(()=>void loadGroup(selectedId));},[selectedId,loadGroup]);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[messages.length]);
  useEffect(()=>{if(!inviteOpen)return;const timer=setTimeout(()=>void api<{data:{users:User[]}}>(`/api/v1/users?query=${encodeURIComponent(contactQuery)}`).then((result)=>setContacts(result.data.users)),250);return()=>clearTimeout(timer);},[inviteOpen,contactQuery]);

  async function createGroup(form:FormData){setBusy(true);try{const result=await api<{data:{group:Group}}>("/api/v1/groups",{method:"POST",body:JSON.stringify({name:form.get("name"),description:form.get("description"),category:form.get("category"),privacy:form.get("privacy")})});setCreateOpen(false);await loadGroups();setSelectedId(result.data.group.id);}finally{setBusy(false);}}
  async function send(){if(!detail||!composer.trim()||busy)return;setBusy(true);try{await api(`/api/v1/conversations/${detail.conversationId}/messages`,{method:"POST",body:JSON.stringify({body:composer})});setComposer("");await loadGroup(detail.id);}finally{setBusy(false);}}
  async function invite(userId:string){if(!detail)return;await api(`/api/v1/groups/${detail.id}/invitations`,{method:"POST",body:JSON.stringify({inviteeUserId:userId,role:"member"})});setInviteOpen(false);setContactQuery("");}
  async function respond(id:string,decision:"accepted"|"declined"){await api(`/api/v1/groups/invitations/${id}`,{method:"PATCH",body:JSON.stringify({decision})});await Promise.all([loadInvitations(),loadGroups()]);}
  async function changeRole(userId:string,role:Role){if(!detail)return;await api(`/api/v1/groups/${detail.id}/members/${userId}`,{method:"PATCH",body:JSON.stringify({role})});await loadGroup(detail.id);}
  async function removeMember(userId:string){if(!detail||!confirm("Remover este participante do grupo?"))return;await api(`/api/v1/groups/${detail.id}/members/${userId}`,{method:"DELETE"});await loadGroup(detail.id);}
  async function updateGroup(form:FormData){if(!detail)return;setBusy(true);try{await api(`/api/v1/groups/${detail.id}`,{method:"PATCH",body:JSON.stringify({name:form.get("name"),description:form.get("description"),category:form.get("category"),privacy:form.get("privacy")})});setSettingsOpen(false);await Promise.all([loadGroups(),loadGroup(detail.id)]);}finally{setBusy(false);}}
  async function deleteGroup(){if(!detail||!confirm(`Excluir o grupo ${detail.name}? O histórico será preservado para auditoria.`))return;setBusy(true);try{await api(`/api/v1/groups/${detail.id}`,{method:"DELETE"});setSettingsOpen(false);setDetail(null);setSelectedId(null);await loadGroups();}finally{setBusy(false);}}

  return <div className="groups-page">
    <header className="page-heading"><div><span className="eyebrow">Comunicação estruturada</span><h1>Grupos</h1><p>Reúna equipes em espaços privados com papéis, convites e histórico administrativo.</p></div><Button className="primary" onClick={()=>setCreateOpen(true)}><Plus size={17}/> Criar grupo</Button></header>
    {invitations.length>0&&<section className="group-invitations card" aria-label="Convites pendentes">{invitations.map((item)=><article key={item.id}><span className="group-symbol"><UserPlus size={18}/></span><div><strong>Convite para {item.groupName}</strong><small>{item.invitedBy} · {roleLabel[item.role]}</small></div><Button className="primary" onClick={()=>void respond(item.id,"accepted")}>Aceitar</Button><Button className="ghost" onClick={()=>void respond(item.id,"declined")}>Recusar</Button></article>)}</section>}
    <section className="group-layout card">
      <aside className="group-list-panel"><div className="group-list-head"><strong>Seus grupos</strong><span>{groups.length}</span></div><div className="group-list">{groups.map((group)=><button key={group.id} className={`group-item ${selectedId===group.id?"active":""}`} onClick={()=>setSelectedId(group.id)}><span className="group-symbol">{group.name.slice(0,2).toUpperCase()}</span><span><strong>{group.name}</strong><small>{group.memberCount} participantes · {roleLabel[group.role]}</small></span></button>)}{groups.length===0&&<div className="conversation-empty"><UsersRound size={28}/><p>Crie seu primeiro grupo profissional.</p></div>}</div></aside>
      {detail?<div className="group-workspace"><header className="group-header"><span className="group-symbol large">{detail.name.slice(0,2).toUpperCase()}</span><div><strong>{detail.name}</strong><span>{detail.description||"Grupo profissional privado"}</span></div><span className="badge"><Shield size={12}/>{detail.privacy}</span>{(detail.role==="owner"||detail.role==="administrator")&&<button className="icon-button" aria-label="Configurações do grupo" onClick={()=>setSettingsOpen(true)}><Settings2 size={17}/></button>}</header><div className="group-main">
        <section className="group-chat"><div className="message-stream">{messages.map((message)=><article key={message.id} className={`message ${message.senderUserId===currentUserId?"mine":""}`}><div className="message-bubble"><small>{message.senderName}</small><p>{message.deletedAt?"Mensagem removida":message.body}</p><footer><time>{new Date(message.createdAt).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</time></footer></div></article>)}{messages.length===0&&<div className="conversation-empty large"><MessageCircle size={36}/><h2>Comece a conversa do grupo</h2><p>As mensagens reutilizam a infraestrutura segura de conversas do Connect.</p></div>}<div ref={endRef}/></div><form className="composer" onSubmit={(event)=>{event.preventDefault();void send();}}><textarea aria-label="Mensagem para o grupo" value={composer} onChange={(event)=>setComposer(event.target.value)} placeholder="Escreva para o grupo"/><Button className="primary" type="submit" disabled={busy||!composer.trim()}><Send size={16}/><span>Enviar</span></Button></form></section>
        <aside className="group-members"><header><div><strong>Participantes</strong><span>{detail.members.length} ativos</span></div>{(detail.role==="owner"||detail.role==="administrator")&&<button className="icon-button" aria-label="Convidar participante" onClick={()=>setInviteOpen(true)}><UserPlus size={17}/></button>}</header><div>{detail.members.map((member)=><article key={member.userId}><span className="avatar">{member.displayName.split(" ").map((part)=>part[0]).join("").slice(0,2)}</span><div><strong>{member.displayName}</strong><small>{roleLabel[member.role]}</small></div>{detail.role==="owner"&&member.role!=="owner"?<select aria-label={`Papel de ${member.displayName}`} value={member.role} onChange={(event)=>void changeRole(member.userId,event.target.value as Role)}><option value="administrator">Administrador</option><option value="moderator">Moderador</option><option value="member">Membro</option><option value="guest">Convidado</option></select>:member.role==="owner"?<Crown size={15}/>:null}{member.role!=="owner"&&(detail.role==="owner"||detail.role==="administrator"||member.userId===currentUserId)&&<button className="member-remove" onClick={()=>void removeMember(member.userId)} aria-label={`Remover ${member.displayName}`}><X size={14}/></button>}</article>)}</div><footer><Settings2 size={14}/><span>Alterações administrativas são auditadas.</span></footer></aside>
      </div></div>:<div className="conversation-empty large"><UsersRound size={42}/><h2>Grupos profissionais</h2><p>Crie um grupo para coordenar pessoas e decisões com rastreabilidade.</p></div>}
    </section>
    {createOpen&&<div className="modal-backdrop" onMouseDown={()=>setCreateOpen(false)}><form className="modal" onMouseDown={(event)=>event.stopPropagation()} action={(form)=>void createGroup(form)}><div className="modal-head"><div><span className="eyebrow">Novo contexto</span><h2>Criar grupo</h2></div><button type="button" className="icon-button" onClick={()=>setCreateOpen(false)}><X size={18}/></button></div><div className="form-grid"><label className="field full"><span>Nome</span><input name="name" required maxLength={120}/></label><label className="field full"><span>Descrição</span><textarea name="description" maxLength={1000}/></label><label className="field"><span>Categoria</span><select name="category"><option value="professional">Profissional</option><option value="technical">Técnico</option><option value="operations">Operações</option></select></label><label className="field"><span>Privacidade</span><select name="privacy"><option value="private">Privado</option><option value="restricted">Restrito</option></select></label></div><div className="form-actions"><Button className="primary" type="submit" disabled={busy}>Criar grupo</Button></div></form></div>}
    {inviteOpen&&<div className="modal-backdrop" onMouseDown={()=>setInviteOpen(false)}><div className="modal" onMouseDown={(event)=>event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">Participantes</span><h2>Convidar pessoa</h2></div><button className="icon-button" onClick={()=>setInviteOpen(false)}><X size={18}/></button></div><label className="conversation-search"><Search size={16}/><input autoFocus value={contactQuery} onChange={(event)=>setContactQuery(event.target.value)} placeholder="Buscar por nome ou e-mail"/></label><div className="contact-results">{contacts.filter((user)=>!detail?.members.some((member)=>member.userId===user.id)).map((user)=><button key={user.id} onClick={()=>void invite(user.id)}><span className="avatar">{user.name.slice(0,2).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span><UserPlus size={16}/></button>)}</div></div></div>}
    {settingsOpen&&detail&&<div className="modal-backdrop" onMouseDown={()=>setSettingsOpen(false)}><form className="modal" onMouseDown={(event)=>event.stopPropagation()} action={(form)=>void updateGroup(form)}><div className="modal-head"><div><span className="eyebrow">Administração</span><h2>Configurações do grupo</h2></div><button type="button" className="icon-button" onClick={()=>setSettingsOpen(false)}><X size={18}/></button></div><div className="form-grid"><label className="field full"><span>Nome</span><input name="name" required maxLength={120} defaultValue={detail.name}/></label><label className="field full"><span>Descrição</span><textarea name="description" maxLength={1000} defaultValue={detail.description}/></label><label className="field"><span>Categoria</span><select name="category" defaultValue={detail.category}><option value="professional">Profissional</option><option value="technical">Técnico</option><option value="operations">Operações</option></select></label><label className="field"><span>Privacidade</span><select name="privacy" defaultValue={detail.privacy}><option value="private">Privado</option><option value="restricted">Restrito</option></select></label></div><div className="group-settings-actions">{detail.role==="owner"&&<Button type="button" className="danger" onClick={()=>void deleteGroup()} disabled={busy}><Trash2 size={15}/> Excluir grupo</Button>}<Button className="primary" type="submit" disabled={busy}>Salvar alterações</Button></div></form></div>}
  </div>;
}
