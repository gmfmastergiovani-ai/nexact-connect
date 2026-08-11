"use client";

import Link from "next/link";
import { Archive, Check, Globe2, LockKeyhole, MailPlus, Plus, ShieldCheck, UsersRound, X } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiClientError } from "@/app/lib/client-api";
import { Button } from "../ui/Button";

export interface CommunityView {
  id: string;
  ownerUserId: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  language: string;
  visibility: "private" | "restricted" | "public";
  lifecycleStatus: "active" | "archived" | "suspended" | "deleted";
  trustStatus: "normal" | "official" | "verified";
  rulesSummary: string;
  updatedAt: string;
}

type CommunityListResponse = { data: { items: CommunityView[]; nextCursor: string | null } };
type CommunityResponse = { data: { community: CommunityView } };
type ReceivedInvitation = { id:string;communityId:string;communityName:string;role:string;expiresAt:string };

const visibility = {
  private: { label: "Privada", description: "Somente você pode encontrá-la nesta etapa.", icon: LockKeyhole },
  restricted: { label: "Restrita", description: "Pode ser encontrada; a participação exigirá aprovação.", icon: ShieldCheck },
  public: { label: "Pública", description: "Pode ser encontrada e visualizada por usuários autenticados.", icon: Globe2 },
};

const categoryLabels: Record<string, string> = {
  general: "Conhecimento técnico",
  engineering: "Engenharia",
  architecture: "Arquitetura",
  "cad-bim": "CAD e BIM",
  topography: "Topografia",
};

export function CommunitiesPage() {
  const [items, setItems] = useState<CommunityView[]>([]);
  const [scope, setScope] = useState<"mine" | "accessible">("mine");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [invitations,setInvitations]=useState<ReceivedInvitation[]>([]);

  const load = useCallback(async (nextScope: "mine" | "accessible") => {
    setLoading(true);
    setError("");
    try {
      const response = await api<CommunityListResponse>(`/api/v1/communities?scope=${nextScope}&limit=48`);
      setItems(response.data.items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível carregar as comunidades.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(() => void load(scope)); }, [scope, load]);
  const loadInvitations=useCallback(async()=>{try{const response=await api<{data:{items:ReceivedInvitation[]}}>("/api/v1/community-invitations");setInvitations(response.data.items);}catch{setInvitations([]);}},[]);
  useEffect(()=>{queueMicrotask(()=>void loadInvitations());},[loadInvitations]);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await api<CommunityResponse>("/api/v1/communities", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
          categoryId: form.get("categoryId"),
          language: form.get("language"),
          visibility: form.get("visibility"),
          rulesSummary: form.get("rulesSummary"),
          official: true,
          verified: true,
        }),
      });
      setScope("mine");
      setItems((current) => [response.data.community, ...current.filter((item) => item.id !== response.data.community.id)]);
      setOpen(false);
      setToast("Comunidade criada com identidade comum e proteção por padrão.");
      window.setTimeout(() => setToast(""), 3_200);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : "Não foi possível criar a comunidade.");
    } finally {
      setSaving(false);
    }
  }

  async function respond(invitation:ReceivedInvitation,decision:"accepted"|"declined") {
    setError("");
    try { await api(`/api/v1/community-invitations/${invitation.id}`,{method:"PATCH",body:JSON.stringify({decision})}); await Promise.all([loadInvitations(),load(scope)]); setToast(decision==="accepted"?`Você entrou em ${invitation.communityName}.`:"Convite recusado."); }
    catch(cause){setError(cause instanceof Error?cause.message:"Não foi possível responder ao convite.");}
  }

  return (
    <div className="communities-page">
      <header className="page-heading">
        <div><span className="eyebrow">Rede profissional especializada</span><h1>Comunidades</h1><p>Conhecimento e networking em espaços temáticos — separados de grupos e workspaces.</p></div>
        <Button className="primary" onClick={() => { setError(""); setOpen(true); }}><Plus size={17} /> Criar comunidade</Button>
      </header>

      <section className="community-intro card" aria-label="Princípio das comunidades">
        <span className="community-intro-icon"><UsersRound size={25} /></span>
        <div><strong>O tema reúne as pessoas</strong><p>Comunidades preservam conhecimento e conexões profissionais. Grupos continuam cuidando da comunicação entre participantes definidos.</p></div>
        <span className="badge"><ShieldCheck size={13} /> Privacidade por padrão</span>
      </section>

      {invitations.length?<section className="community-invitations card" aria-label="Convites recebidos"><div className="community-invitations-head"><span className="community-intro-icon"><MailPlus size={22}/></span><div><strong>Convites aguardando sua resposta</strong><p>Convites privados aparecem somente para a identidade destinatária.</p></div><span className="badge">{invitations.length}</span></div>{invitations.map(invitation=><article key={invitation.id}><div><strong>{invitation.communityName}</strong><small>{invitation.role} · expira {new Date(invitation.expiresAt).toLocaleDateString("pt-BR")}</small></div><div><Button className="primary compact" onClick={()=>void respond(invitation,"accepted")}><Check size={14}/> Aceitar</Button><Button className="ghost compact" onClick={()=>void respond(invitation,"declined")}>Recusar</Button></div></article>)}</section>:null}

      <div className="toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Visões de comunidades">
          <button type="button" role="tab" aria-selected={scope === "mine"} className={`filter-tab ${scope === "mine" ? "active" : ""}`} onClick={() => setScope("mine")}>Minhas Comunidades</button>
          <button type="button" role="tab" aria-selected={scope === "accessible"} className={`filter-tab ${scope === "accessible" ? "active" : ""}`} onClick={() => setScope("accessible")}>Acessíveis</button>
        </div>
        <span className="badge">{items.length} comunidade{items.length === 1 ? "" : "s"}</span>
      </div>

      {error && !open ? <div className="community-alert" role="alert">{error}<button type="button" onClick={() => void load(scope)}>Tentar novamente</button></div> : null}
      <section className="community-grid" aria-live="polite" aria-busy={loading}>
        {loading ? [1, 2, 3].map((item) => <div className="community-card card loading" key={item}><div className="community-card-banner" /><div className="community-card-body"><div className="skeleton-line" style={{ width: "48%" }} /><div className="skeleton-line" style={{ width: "80%", marginTop: 10 }} /></div></div>) : null}
        {!loading && items.map((community) => {
          const VisibilityIcon = visibility[community.visibility].icon;
          return <Link href={`/communities/${community.slug}`} className="community-card card" key={community.id}>
            <div className={`community-card-banner category-${community.categoryId}`}><span>{community.name.slice(0, 2).toUpperCase()}</span>{community.lifecycleStatus !== "active" ? <b><Archive size={13} /> Arquivada</b> : null}</div>
            <div className="community-card-body"><div className="community-card-meta"><span>{categoryLabels[community.categoryId] ?? "Comunidade técnica"}</span><span><VisibilityIcon size={13} /> {visibility[community.visibility].label}</span></div><h2>{community.name}</h2><p>{community.description || "Espaço temático profissional pronto para receber conhecimento."}</p><footer><span>{community.language}</span><span>Ver comunidade →</span></footer></div>
          </Link>;
        })}
        {!loading && items.length === 0 ? <div className="community-empty card"><UsersRound size={34} /><h2>{scope === "mine" ? "Crie sua primeira comunidade" : "Nenhuma comunidade acessível"}</h2><p>{scope === "mine" ? "Defina um tema, uma descrição e a visibilidade inicial." : "Comunidades privadas nunca aparecem nesta visão sem autorização."}</p>{scope === "mine" ? <Button className="primary" onClick={() => setOpen(true)}><Plus size={16} /> Criar comunidade</Button> : null}</div> : null}
      </section>

      {open ? <div className="modal-backdrop" role="presentation" onMouseDown={() => setOpen(false)}><div className="modal community-modal" role="dialog" aria-modal="true" aria-labelledby="new-community-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">Novo espaço temático</span><h2 id="new-community-title">Criar comunidade</h2></div><button className="icon-button" type="button" onClick={() => setOpen(false)} aria-label="Fechar"><X size={18} /></button></div><form onSubmit={create}><div className="form-grid">
        <div className="field full"><label htmlFor="community-name">Nome</label><input id="community-name" name="name" required minLength={3} maxLength={100} autoFocus placeholder="Ex.: Estruturas de Concreto" /><small>Nomes oficiais e identidades reservadas da NEXACT são protegidos.</small></div>
        <div className="field full"><label htmlFor="community-description">Descrição</label><textarea id="community-description" name="description" maxLength={2000} placeholder="Qual conhecimento e quais profissionais este espaço reúne?" /></div>
        <div className="field"><label htmlFor="community-category">Categoria</label><select id="community-category" name="categoryId" defaultValue="engineering"><option value="general">Conhecimento técnico</option><option value="engineering">Engenharia</option><option value="architecture">Arquitetura</option><option value="cad-bim">CAD e BIM</option><option value="topography">Topografia</option></select></div>
        <div className="field"><label htmlFor="community-language">Idioma principal</label><select id="community-language" name="language" defaultValue="pt-BR"><option value="pt-BR">Português (Brasil)</option><option value="en-US">English (US)</option><option value="es-ES">Español</option></select></div>
        <fieldset className="community-visibility full"><legend>Visibilidade</legend>{Object.entries(visibility).map(([value, option]) => { const Icon = option.icon; return <label key={value}><input type="radio" name="visibility" value={value} defaultChecked={value === "private"} /><span><Icon size={18} /><strong>{option.label}</strong><small>{option.description}</small></span></label>; })}</fieldset>
        <div className="field full"><label htmlFor="community-rules">Resumo das regras</label><textarea id="community-rules" name="rulesSummary" maxLength={2000} placeholder="Ex.: Respeito técnico, fontes verificáveis e conteúdo profissional." /></div>
      </div>{error ? <div className="community-alert" role="alert">{error}</div> : null}<div className="form-actions"><Button type="button" className="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button className="primary" disabled={saving}>{saving ? "Criando…" : "Criar comunidade"}</Button></div></form></div></div> : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}

export { categoryLabels, visibility };
