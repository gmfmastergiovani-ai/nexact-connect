"use client";

import Link from "next/link";
import { Archive, ArrowLeft, Globe2, LockKeyhole, Settings2, ShieldCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "../ui/Button";
import { categoryLabels, type CommunityView, visibility } from "./CommunitiesPage";
import { CommunityGovernance } from "./CommunityGovernance";

type Response = { data: { community: CommunityView } };

export function CommunityDetailPage({ slug }: { slug: string }) {
  const router = useRouter();
  const [community, setCommunity] = useState<CommunityView | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [settings, setSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [related,setRelated]=useState<{id:string;slug:string;name:string;description:string;categoryName:string|null}[]>([]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [communityResponse, sessionResponse] = await Promise.all([
        api<Response>(`/api/v1/communities/by-slug/${encodeURIComponent(slug)}`),
        api<{ data: { session: { userId: string } } }>("/api/v1/auth/session"),
      ]);
      setCommunity(communityResponse.data.community);
      setCurrentUserId(sessionResponse.data.session.userId);
      const relatedResponse=await api<{data:{items:{id:string;slug:string;name:string;description:string;categoryName:string|null}[]}}>(`/api/v1/community-directory/related/${communityResponse.data.community.id}`);
      setRelated(relatedResponse.data.items);
    } catch {
      setError("Esta comunidade não existe ou não está disponível para sua identidade.");
    } finally { setLoading(false); }
  }, [slug]);

  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  useEffect(() => {
    if (!settings) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSettings(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [settings]);

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!community) return;
    setSaving(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await api<Response>(`/api/v1/communities/${community.id}`, { method: "PATCH", body: JSON.stringify({ name: form.get("name"), description: form.get("description"), categoryId: form.get("categoryId"), language: form.get("language"), visibility: form.get("visibility"), rulesSummary: form.get("rulesSummary"), ownerId: "forbidden", trustStatus: "official" }) });
      setCommunity(response.data.community); setSettings(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível salvar."); }
    finally { setSaving(false); }
  }

  async function archive() {
    if (!community || !window.confirm(`Arquivar ${community.name}? O histórico será preservado.`)) return;
    setSaving(true);
    try { await api(`/api/v1/communities/${community.id}`, { method: "DELETE" }); router.push("/communities"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível arquivar."); setSaving(false); }
  }

  if (loading) return <div className="community-detail-loading card" aria-busy="true"><div className="skeleton-line" style={{ width: "35%" }} /><div className="skeleton-line" style={{ width: "70%", marginTop: 12 }} /></div>;
  if (!community || error && !settings) return <section className="community-empty card" role="alert"><LockKeyhole size={34} /><h1>Comunidade indisponível</h1><p>{error}</p><Link href="/communities" className="button secondary"><ArrowLeft size={16} /> Voltar às comunidades</Link></section>;

  const owner = community.ownerUserId === currentUserId;
  const canConfigure = owner && community.lifecycleStatus === "active";
  const VisibilityIcon = visibility[community.visibility].icon;
  return <div className="community-detail">
    <Link href="/communities" className="community-back"><ArrowLeft size={16} /> Comunidades</Link>
    <header className={`community-hero category-${community.categoryId}`}><div className="community-hero-overlay"><span className="community-avatar">{community.name.slice(0, 2).toUpperCase()}</span><div><span className="eyebrow">{categoryLabels[community.categoryId] ?? "Comunidade técnica"}</span><h1>{community.name}</h1><p>{community.description || "Espaço temático profissional do NEXACT Connect."}</p><div className="community-hero-badges"><span><VisibilityIcon size={14} /> {visibility[community.visibility].label}</span><span><Globe2 size={14} /> {community.language}</span>{community.lifecycleStatus === "archived" ? <span><Archive size={14} /> Arquivada</span> : null}{community.trustStatus !== "normal" ? <span><ShieldCheck size={14} /> {community.trustStatus}</span> : null}</div></div>{canConfigure ? <Button className="secondary" onClick={() => setSettings(true)}><Settings2 size={16} /> Configurações</Button> : null}</div></header>
    <CommunityGovernance community={community}/>
    {related.length?<section className="related-communities card"><div><span className="eyebrow">Descoberta determinística</span><h2>Comunidades relacionadas</h2><p>Categoria, subcategoria e tags — sem IA.</p></div><div>{related.map(item=><Link href={`/communities/${item.slug}`} key={item.id}><strong>{item.name}</strong><small>{item.categoryName??"Comunidade técnica"}</small><span>{item.description||"Explorar comunidade"}</span></Link>)}</div></section>:null}
    {settings ? <div className="modal-backdrop" onMouseDown={() => setSettings(false)}><div className="modal community-modal" role="dialog" aria-modal="true" aria-labelledby="community-settings-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">Administração do proprietário</span><h2 id="community-settings-title">Configurações básicas</h2></div><button type="button" className="icon-button" onClick={() => setSettings(false)} aria-label="Fechar"><X size={18} /></button></div><form onSubmit={update}><div className="form-grid"><div className="field full"><label htmlFor="edit-community-name">Nome</label><input id="edit-community-name" name="name" required minLength={3} maxLength={100} defaultValue={community.name} autoFocus /></div><div className="field full"><label htmlFor="edit-community-description">Descrição</label><textarea id="edit-community-description" name="description" maxLength={2000} defaultValue={community.description} /></div><div className="field"><label htmlFor="edit-community-category">Categoria</label><select id="edit-community-category" name="categoryId" defaultValue={community.categoryId}><option value="general">Conhecimento técnico</option><option value="engineering">Engenharia</option><option value="architecture">Arquitetura</option><option value="cad-bim">CAD e BIM</option><option value="topography">Topografia</option></select></div><div className="field"><label htmlFor="edit-community-language">Idioma</label><select id="edit-community-language" name="language" defaultValue={community.language}><option value="pt-BR">Português (Brasil)</option><option value="en-US">English (US)</option><option value="es-ES">Español</option></select></div><div className="field full"><label htmlFor="edit-community-visibility">Visibilidade</label><select id="edit-community-visibility" name="visibility" defaultValue={community.visibility}><option value="private">Privada — somente autorizados</option><option value="restricted">Restrita — descoberta permitida</option><option value="public">Pública — descoberta e visualização</option></select></div><div className="field full"><label htmlFor="edit-community-rules">Resumo das regras</label><textarea id="edit-community-rules" name="rulesSummary" maxLength={2000} defaultValue={community.rulesSummary} /></div></div>{error ? <div className="community-alert" role="alert">{error}</div> : null}<div className="community-settings-actions"><Button type="button" className="danger" onClick={() => void archive()} disabled={saving}><Archive size={16} /> Arquivar</Button><Button className="primary" disabled={saving}>{saving ? "Salvando…" : "Salvar alterações"}</Button></div></form></div></div> : null}
  </div>;
}
