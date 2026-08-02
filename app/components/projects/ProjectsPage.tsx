"use client";

import { Archive, FolderKanban, Plus, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "../ui/Button";

interface Project { id: string; name: string; description: string; status: string; visibility: string; updatedAt: string; }
type ProjectsResponse = { data: { items: Project[] } };
type ProjectResponse = { data: { project: Project } };

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filter, setFilter] = useState("active");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  async function load() {
    try { const response = await api<ProjectsResponse>("/api/v1/projects?limit=50"); setProjects(response.data.items); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await api<ProjectResponse>("/api/v1/projects", { method: "POST", body: JSON.stringify({ name: form.get("name"), description: form.get("description"), visibility: form.get("visibility"), language: "pt-BR" }) });
      setProjects((current) => [response.data.project, ...current]);
      setOpen(false); setToast("Projeto criado com segurança"); setTimeout(() => setToast(""), 2600);
    } finally { setSaving(false); }
  }

  async function archive(projectId: string) {
    const response = await api<ProjectResponse>(`/api/v1/projects/${projectId}`, { method: "DELETE" });
    setProjects((current) => current.map((project) => project.id === projectId ? response.data.project : project));
  }

  const visible = projects.filter((project) => filter === "all" || project.status === filter);

  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">Organização técnica</span><h1>Projetos</h1><p>Contextos seguros para reunir trabalho, participantes e histórico.</p></div><Button className="primary" onClick={() => setOpen(true)}><Plus size={17} /> Novo projeto</Button></div>
      <div className="toolbar"><div className="filter-tabs" role="tablist" aria-label="Filtrar projetos">{[["active","Ativos"],["archived","Arquivados"],["all","Todos"]].map(([value,label]) => <button key={value} type="button" className={`filter-tab ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)}>{label}</button>)}</div><span className="badge">{visible.length} projeto{visible.length === 1 ? "" : "s"}</span></div>
      <section className="project-list">
        {loading ? [1,2,3].map((item) => <div className="card project-row" key={item}><span className="project-symbol"><FolderKanban size={20} /></span><div><div className="skeleton-line" style={{width:"45%"}} /><div className="skeleton-line" style={{width:"70%",marginTop:8}} /></div></div>) : null}
        {!loading && visible.map((project) => <article className="card project-row" key={project.id}><span className="project-symbol"><FolderKanban size={20} /></span><div><h3>{project.name}</h3><p>{project.description || "Sem descrição"}</p></div><span className="project-row-date">Atualizado {new Date(project.updatedAt).toLocaleDateString("pt-BR")}</span>{project.status === "active" ? <button className="icon-button" type="button" onClick={() => archive(project.id)} aria-label={`Arquivar ${project.name}`}><Archive size={16} /></button> : <span className="badge">Arquivado</span>}</article>)}
        {!loading && visible.length === 0 ? <div className="card empty"><FolderKanban size={30} /><h3>Nenhum projeto nesta visão</h3><p>Altere o filtro ou crie um novo projeto.</p></div> : null}
      </section>

      {open ? <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-project-title"><div className="modal-head"><h2 id="new-project-title">Criar novo projeto</h2><button className="icon-button" type="button" onClick={() => setOpen(false)} aria-label="Fechar"><X size={17} /></button></div><form onSubmit={create}><div className="form-grid"><div className="field full"><label htmlFor="project-name">Nome do projeto</label><input id="project-name" name="name" required minLength={2} maxLength={120} placeholder="Ex.: Residencial Horizonte" autoFocus /></div><div className="field full"><label htmlFor="project-description">Descrição</label><textarea id="project-description" name="description" maxLength={2000} placeholder="Objetivo e contexto principal" /></div><div className="field"><label htmlFor="project-visibility">Visibilidade</label><select id="project-visibility" name="visibility" defaultValue="private"><option value="private">Privado</option><option value="organization">Organização</option><option value="public">Público</option></select></div></div><div className="form-actions"><Button className="primary" disabled={saving}>{saving ? "Criando…" : "Criar projeto"}</Button></div></form></div></div> : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </>
  );
}
