"use client";

import Link from "next/link";
import { ArrowRight, Building2, FolderKanban, MessageCircle, Plus, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/app/lib/client-api";

interface Project { id: string; name: string; description: string; status: string; updatedAt: string; }
type ProjectsResponse = { data: { items: Project[] } };
type ProfileResponse = { data: { profile: { identity: { displayName: string } | null } } };

export function Dashboard() {
  const [name, setName] = useState("profissional");
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    Promise.all([
      api<ProfileResponse>("/api/v1/me/profile"),
      api<ProjectsResponse>("/api/v1/projects?limit=3"),
    ]).then(([profile, projectList]) => {
      setName(profile.data.profile.identity?.displayName?.split(" ")[0] ?? "profissional");
      setProjects(projectList.data.items.filter((project) => project.status !== "archived"));
    }).catch(() => undefined);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">Centro de colaboração</span>
          <h1>Olá, {name}.<br />Seu trabalho, conectado.</h1>
          <p>Reúna projetos, decisões e pessoas no mesmo contexto profissional — com rastreabilidade desde o primeiro passo.</p>
          <div className="hero-actions"><Link className="button primary" href="/projects"><Plus size={17} /> Novo projeto</Link><Link className="button secondary" href="/projects">Explorar workspace <ArrowRight size={16} /></Link></div>
        </div>
      </section>

      <section className="stats-grid" aria-label="Resumo do workspace">
        <article className="stat-card"><div className="stat-top"><span>Projetos ativos</span><span className="stat-icon"><FolderKanban size={17} /></span></div><strong className="stat-value">{projects.length}</strong><div className="stat-foot">Contextos sob sua gestão</div></article>
        <article className="stat-card"><div className="stat-top"><span>Colaboradores</span><span className="stat-icon"><UsersRound size={17} /></span></div><strong className="stat-value">1</strong><div className="stat-foot">Você no workspace pessoal</div></article>
        <article className="stat-card"><div className="stat-top"><span>Conversas</span><span className="stat-icon"><MessageCircle size={17} /></span></div><strong className="stat-value">0</strong><div className="stat-foot">Comunicação consolidada na Fase 02</div></article>
        <article className="stat-card"><div className="stat-top"><span>Organizações</span><span className="stat-icon"><Building2 size={17} /></span></div><strong className="stat-value">0</strong><div className="stat-foot">Infraestrutura preparada</div></article>
      </section>

      <div className="section-head"><h2>Projetos recentes</h2><Link href="/projects">Ver todos <ArrowRight size={12} /></Link></div>
      {projects.length ? (
        <section className="project-grid">
          {projects.map((project) => <Link href="/projects" className="card project-card" key={project.id}><div className="project-card-head"><span className="project-symbol"><FolderKanban size={20} /></span><span className="badge">Ativo</span></div><h3>{project.name}</h3><p>{project.description || "Projeto colaborativo NEXACT"}</p><div className="project-meta"><span>Workspace pessoal</span><span>{new Date(project.updatedAt).toLocaleDateString("pt-BR")}</span></div></Link>)}
        </section>
      ) : (
        <section className="card empty"><FolderKanban size={30} /><h3>Seu primeiro projeto começa aqui</h3><p>Crie um contexto para organizar pessoas, decisões e documentos.</p><Link href="/projects" className="button primary">Criar projeto</Link></section>
      )}
    </>
  );
}
