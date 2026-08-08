"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, ChevronDown, CircleHelp, Files, FolderKanban, Gauge, LayoutGrid, MessageCircle, Moon, Search, Settings, ShieldCheck, Sparkles, Sun, UsersRound } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/app/lib/client-api";

const navigation = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/projects", label: "Projetos", icon: FolderKanban },
  { href: "/conversations", label: "Conversas", icon: MessageCircle },
  { href: "/groups", label: "Grupos", icon: UsersRound },
  { href: "/communities", label: "Comunidades", icon: UsersRound },
  { href: "/files", label: "Arquivos", icon: Files },
  { href: "/companies", label: "Empresas", icon: Building2 },
  { href: "/settings", label: "Configurações", icon: Settings },
  { href: "/admin", label: "Administração", icon: ShieldCheck },
];

type ProfileResponse = { data: { profile: { identity: { displayName: string; email: string } | null; connect: { professionalTitle: string } | null } } };

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [profile, setProfile] = useState({ name: "Conectando…", email: "NEXACT ID", title: "" });

  useEffect(() => {
    const stored = window.localStorage.getItem("nexact-theme");
    const useDark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const frame = window.requestAnimationFrame(() => {
      setDark(useDark);
      document.documentElement.dataset.theme = useDark ? "dark" : "light";
    });
    api<ProfileResponse>("/api/v1/me/profile")
      .then(({ data }) => setProfile({
        name: data.profile.identity?.displayName ?? "Usuário NEXACT",
        email: data.profile.identity?.email ?? "Identidade protegida",
        title: data.profile.connect?.professionalTitle ?? "",
      }))
      .catch(() => setProfile({ name: "Visitante", email: "Conecte seu NEXACT ID", title: "" }));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    window.localStorage.setItem("nexact-theme", next ? "dark" : "light");
  }

  const initials = profile.name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navegação principal">
        <Link href="/" className="brand" aria-label="NEXACT Connect — início">
          <span className="brand-mark">NX</span>
          <span className="brand-copy"><strong>NEXACT Connect</strong><span>Plataforma colaborativa</span></span>
        </Link>
        <button className="workspace-switch" type="button" aria-label="Selecionar workspace">
          <LayoutGrid size={17} /><div><strong>Meu workspace</strong><small>Ambiente pessoal</small></div><ChevronDown size={15} />
        </button>
        <div className="nav-label">Trabalho</div>
        <nav className="nav">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return <Link key={href} href={href} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}><Icon size={18} /><span>{label}</span></Link>;
          })}
        </nav>
        <div className="sidebar-foot">
          <span className="avatar inverted">{initials || "NX"}</span>
          <span className="sidebar-user"><strong>{profile.name}</strong><span>{profile.title || profile.email}</span></span>
          <ChevronDown size={15} />
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <Link href="/" className="mobile-brand"><span className="brand-mark">NX</span><span>Connect</span></Link>
          <label className="global-search">
            <Search size={18} aria-hidden="true" />
            <input type="search" placeholder="Buscar pessoas, projetos e conversas" aria-label="Buscar na plataforma" />
            <span className="shortcut">⌘ K</span>
          </label>
          <div className="top-actions">
            <button className="icon-button" type="button" onClick={toggleTheme} aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button" type="button" aria-label="Ajuda"><CircleHelp size={18} /></button>
            <button className="icon-button" type="button" aria-label="Notificações"><Bell size={18} /><span className="notification-dot" /></button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>

      <aside className="right-rail" aria-label="Contexto e atividade">
        <section className="rail-section">
          <h2>Ambiente protegido</h2>
          <div className="rail-card secure-row"><ShieldCheck size={20} /><div><strong>Identidade NEXACT ID</strong><p>Sessão segura e permissões verificadas em cada contexto.</p></div></div>
        </section>
        <section className="rail-section">
          <h2>Atividade recente</h2>
          <div className="activity-list">
            <div className="activity"><span className="activity-icon"><FolderKanban size={14} /></span><div><p>Fundação de Projetos preparada</p><time>Hoje, 09:42</time></div></div>
            <div className="activity"><span className="activity-icon"><ShieldCheck size={14} /></span><div><p>Arquitetura de segurança sincronizada</p><time>Hoje, 08:15</time></div></div>
            <div className="activity"><span className="activity-icon"><Sparkles size={14} /></span><div><p>Próxima etapa: comunicação privada</p><time>Fase 02</time></div></div>
          </div>
        </section>
      </aside>
    </div>
  );
}
