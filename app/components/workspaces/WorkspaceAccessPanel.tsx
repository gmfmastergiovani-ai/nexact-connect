"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Archive, ShieldCheck, UserPlus, UsersRound, X } from "lucide-react";
import { api, ApiClientError } from "@/app/lib/client-api";
import { Button } from "../ui/Button";

type Member = { id:string; userId:string; displayName:string; email:string; role:string; status:string };
type Invitation = { id:string; displayName:string; email:string; role:string; status:string; expiresAt:string };
type Team = { id:string; name:string; description:string; memberCount:number };
type Overview = { data:{ members:Member[]; invitations:Invitation[]; teams:Team[]; capabilities:{ manage:boolean } } };
type TeamDetail = { data:{ team:Team; members:Member[] } };

const labels:Record<string,string> = { owner:"Proprietário", administrator:"Administrador", project_manager:"Gerente de projetos", contributor:"Colaborador", viewer:"Visualizador" };

export function WorkspaceAccessPanel({ workspaceId }:{ workspaceId:string }) {
  const [state,setState] = useState<Overview["data"]|null>(null);
  const [team,setTeam] = useState<TeamDetail["data"]|null>(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const load = () => api<Overview>(`/api/v1/workspaces/${workspaceId}/access`).then(response=>setState(response.data)).catch(()=>setError("Não foi possível carregar a equipe."));
  useEffect(()=>{ void load(); },[workspaceId]);

  async function openTeam(id:string) { try { const response=await api<TeamDetail>(`/api/v1/workspaces/${workspaceId}/teams/${id}/members`);setTeam(response.data); } catch { setError("Equipe indisponível."); } }
  async function act(url:string,options:RequestInit,refreshTeam=true) { setBusy(true);setError("");try { await api(url,options);await load();if(team&&refreshTeam)await openTeam(team.team.id); } catch(cause) { setError(cause instanceof ApiClientError?cause.message:"Operação não concluída"); } finally { setBusy(false); } }
  async function invite(event:FormEvent<HTMLFormElement>) { event.preventDefault();const element=event.currentTarget,form=new FormData(element);await act(`/api/v1/workspaces/${workspaceId}/invitations`,{method:"POST",body:JSON.stringify({email:form.get("email"),role:form.get("role")})});element.reset(); }
  async function createTeam(event:FormEvent<HTMLFormElement>) { event.preventDefault();const element=event.currentTarget,form=new FormData(element);await act(`/api/v1/workspaces/${workspaceId}/teams`,{method:"POST",body:JSON.stringify({name:form.get("name"),description:form.get("description")})});element.reset(); }
  async function updateTeam(event:FormEvent<HTMLFormElement>) { event.preventDefault();if(!team)return;const form=new FormData(event.currentTarget);await act(`/api/v1/workspaces/${workspaceId}/teams/${team.team.id}`,{method:"PATCH",body:JSON.stringify({name:form.get("name"),description:form.get("description")})}); }
  async function archiveTeam() { if(!team||!window.confirm(`Arquivar a equipe ${team.team.name}? Os acessos derivados exclusivamente dela serão revogados.`))return;await act(`/api/v1/workspaces/${workspaceId}/teams/${team.team.id}`,{method:"DELETE"},false);setTeam(null); }

  if(!state)return <section className="card access-panel"><h2>Equipe e permissões</h2><p>{error||"Carregando vínculos autorizados…"}</p></section>;
  return <section className="card access-panel" aria-labelledby="workspace-access-title">
    <div className="access-heading"><div><span className="eyebrow">Governança do Workspace</span><h2 id="workspace-access-title">Equipe e permissões</h2></div><ShieldCheck size={22}/></div>
    <p className="access-intro">Papéis e origens de acesso são aplicados no servidor. Remoções revogam o acesso imediatamente.</p>
    {error?<p className="form-error" role="alert">{error}</p>:null}
    {state.capabilities.manage?<div className="access-forms">
      <form onSubmit={invite}><h3><UserPlus size={16}/>Convidar participante</h3><input name="email" type="email" placeholder="email@nexact.com" required/><select name="role" defaultValue="contributor"><option value="administrator">Administrador</option><option value="project_manager">Gerente de projetos</option><option value="contributor">Colaborador</option><option value="viewer">Visualizador</option></select><Button className="primary" disabled={busy}>Enviar convite</Button></form>
      <form onSubmit={createTeam}><h3><UsersRound size={16}/>Criar equipe</h3><input name="name" placeholder="Ex.: Estruturas" minLength={2} maxLength={120} required/><input name="description" placeholder="Descrição opcional" maxLength={500}/><Button className="secondary" disabled={busy}>Criar equipe</Button></form>
    </div>:null}
    <div className="access-columns"><div><h3>Participantes <span>{state.members.length}</span></h3><div className="access-list">{state.members.map(member=><article key={member.id}><div className="member-avatar">{member.displayName.slice(0,2).toUpperCase()}</div><div><strong>{member.displayName}</strong><small>{member.email}</small></div>{state.capabilities.manage&&member.role!=="owner"?<><select aria-label={`Papel de ${member.displayName}`} value={member.role} disabled={busy} onChange={event=>{const role=event.target.value;if(role!=="administrator"||window.confirm(`Conceder papel de Administrador a ${member.displayName}?`))void act(`/api/v1/workspaces/${workspaceId}/members/${member.id}`,{method:"PATCH",body:JSON.stringify({role})});}}>{Object.entries(labels).filter(([value])=>value!=="owner").map(([value,label])=><option value={value} key={value}>{label}</option>)}</select><button className="icon-button" type="button" aria-label={`Remover ${member.displayName}`} onClick={()=>{if(window.confirm(`Remover ${member.displayName} do Workspace?`))void act(`/api/v1/workspaces/${workspaceId}/members/${member.id}`,{method:"DELETE"});}}><X size={15}/></button></>:<span className="access-origin">{labels[member.role]??member.role}</span>}</article>)}</div></div>
      <div><h3>Equipes <span>{state.teams.length}</span></h3><div className="access-list teams">{state.teams.length?state.teams.map(item=><button type="button" key={item.id} onClick={()=>void openTeam(item.id)}><UsersRound size={17}/><span><strong>{item.name}</strong><small>{item.memberCount} participante(s) · {item.description||"Sem descrição"}</small></span></button>):<p>Nenhuma equipe criada.</p>}</div>{state.invitations.length?<><h3>Convites pendentes <span>{state.invitations.length}</span></h3><div className="access-list">{state.invitations.map(invitation=><article key={invitation.id}><div><strong>{invitation.displayName}</strong><small>{invitation.email} · {labels[invitation.role]}</small></div>{state.capabilities.manage?<button className="icon-button" type="button" aria-label="Cancelar convite" onClick={()=>{if(window.confirm(`Cancelar o convite de ${invitation.displayName}?`))void act(`/api/v1/workspaces/${workspaceId}/invitations/${invitation.id}`,{method:"DELETE"});}}><X size={15}/></button>:null}</article>)}</div></>:null}</div>
    </div>
    {team?<div className="modal-backdrop" role="presentation"><div className="modal access-team-modal" role="dialog" aria-modal="true" aria-labelledby="team-title"><div className="modal-head"><div><span className="eyebrow">Equipe do Workspace</span><h2 id="team-title">{team.team.name}</h2></div><button className="icon-button" type="button" onClick={()=>setTeam(null)} aria-label="Fechar">×</button></div>
      {state.capabilities.manage?<><form className="team-add" onSubmit={updateTeam}><input name="name" aria-label="Nome da equipe" defaultValue={team.team.name} minLength={2} maxLength={120} required/><input name="description" aria-label="Descrição da equipe" defaultValue={team.team.description} maxLength={500}/><Button className="secondary" disabled={busy}>Salvar equipe</Button></form><form className="team-add" onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);void act(`/api/v1/workspaces/${workspaceId}/teams/${team.team.id}/members`,{method:"POST",body:JSON.stringify({userId:form.get("userId")})});}}><select name="userId" required defaultValue=""><option value="" disabled>Selecionar membro do Workspace</option>{state.members.filter(member=>!team.members.some(teamMember=>teamMember.userId===member.userId)).map(member=><option key={member.userId} value={member.userId}>{member.displayName}</option>)}</select><Button className="primary" disabled={busy}>Adicionar</Button></form></>:null}
      <div className="access-list">{team.members.map(member=><article key={member.id}><div><strong>{member.displayName}</strong><small>{member.email}</small></div>{state.capabilities.manage?<button className="button secondary" type="button" onClick={()=>{if(window.confirm(`Remover ${member.displayName} desta equipe?`))void act(`/api/v1/workspaces/${workspaceId}/teams/${team.team.id}/members/${member.id}`,{method:"DELETE"});}}>Remover</button>:null}</article>)}</div>
      {state.capabilities.manage?<div className="form-actions"><Button className="secondary danger" type="button" onClick={()=>void archiveTeam()} disabled={busy}><Archive size={15}/>Arquivar equipe</Button></div>:null}
    </div></div>:null}
  </section>;
}
