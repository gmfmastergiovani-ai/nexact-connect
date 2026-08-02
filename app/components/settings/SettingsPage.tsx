"use client";

import { Laptop, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "../ui/Button";

type Profile = { identity: { displayName: string; email: string } | null; connect: { professionalTitle: string; professionalBio: string; specialties: string[]; availability: string; preferredLocale: string; timezone: string } | null };
type Preferences = { theme: string; language: string; homePage: string };
type Session = { id: string; status: string; lastActivityAt: string; device: { platform: string; clientName: string } | null };

export function SettingsPage() {
  const [tab, setTab] = useState("profile");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([
      api<{data:{profile:Profile}}>("/api/v1/me/profile"),
      api<{data:{preferences:Preferences}}>("/api/v1/me/preferences"),
      api<{data:{sessions:Session[]}}>("/api/v1/me/sessions"),
    ]).then(([p, pref, s]) => { setProfile(p.data.profile); setPreferences(pref.data.preferences); setSessions(s.data.sessions); }).catch(() => undefined);
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const response = await api<{data:{profile:Profile}}>("/api/v1/me/profile", { method:"PATCH", body: JSON.stringify({ professionalTitle: form.get("title"), professionalBio: form.get("bio"), specialties: String(form.get("specialties") ?? "").split(",").map((v) => v.trim()).filter(Boolean), timezone: form.get("timezone"), preferredLocale: form.get("locale") }) });
    setProfile(response.data.profile); setSaved(true); setTimeout(() => setSaved(false), 2200);
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const response = await api<{data:{preferences:Preferences}}>("/api/v1/me/preferences", { method:"PATCH", body: JSON.stringify({ theme: form.get("theme"), language: form.get("language"), homePage: form.get("homePage") }) });
    setPreferences(response.data.preferences); setSaved(true); setTimeout(() => setSaved(false), 2200);
  }

  return <>
    <div className="page-heading"><div><span className="eyebrow">Experiência pessoal</span><h1>Configurações</h1><p>Personalize o Connect sem alterar sua identidade central do NEXACT ID.</p></div></div>
    <div className="settings-layout"><aside className="card settings-nav" aria-label="Seções de configuração">{[["profile","Perfil Connect"],["appearance","Aparência"],["sessions","Sessões"]].map(([value,label]) => <button type="button" key={value} className={tab===value?"active":""} onClick={() => setTab(value)}>{label}</button>)}</aside>
      <section className="card settings-panel">
        {tab === "profile" ? <><h2>Perfil profissional</h2><p>Nome e e-mail abaixo são sincronizados pelo NEXACT ID e não podem ser alterados aqui.</p><form onSubmit={saveProfile}><div className="form-grid"><div className="field"><label>Nome</label><input value={profile?.identity?.displayName ?? "Carregando…"} disabled /></div><div className="field"><label>E-mail</label><input value={profile?.identity?.email ?? "Carregando…"} disabled /></div><div className="field full"><label htmlFor="profile-title">Cargo exibido</label><input id="profile-title" name="title" defaultValue={profile?.connect?.professionalTitle ?? ""} key={`title-${profile?.connect?.professionalTitle}`} /></div><div className="field full"><label htmlFor="profile-bio">Descrição profissional</label><textarea id="profile-bio" name="bio" defaultValue={profile?.connect?.professionalBio ?? ""} key={`bio-${profile?.connect?.professionalBio}`} /></div><div className="field full"><label htmlFor="profile-specialties">Especialidades</label><input id="profile-specialties" name="specialties" defaultValue={profile?.connect?.specialties.join(", ") ?? ""} key={`specialties-${profile?.connect?.specialties.join()}`} placeholder="CAD, Engenharia, Gestão" /></div><div className="field"><label htmlFor="profile-locale">Idioma</label><select id="profile-locale" name="locale" defaultValue={profile?.connect?.preferredLocale ?? "pt-BR"}><option value="pt-BR">Português (Brasil)</option><option value="en-US">English</option><option value="es-ES">Español</option></select></div><div className="field"><label htmlFor="profile-timezone">Fuso horário</label><select id="profile-timezone" name="timezone" defaultValue={profile?.connect?.timezone ?? "America/Sao_Paulo"}><option value="America/Sao_Paulo">São Paulo (UTC−3)</option><option value="UTC">UTC</option></select></div></div><div className="form-actions"><Button className="primary"><Save size={16} /> Salvar perfil</Button></div></form></> : null}
        {tab === "appearance" ? <><h2>Aparência e comportamento</h2><p>Preferências específicas deste ambiente colaborativo.</p><form onSubmit={savePreferences}><div className="form-grid"><div className="field"><label htmlFor="theme">Tema</label><select id="theme" name="theme" defaultValue={preferences?.theme ?? "system"}><option value="system">Usar sistema</option><option value="light">Claro</option><option value="dark">Escuro</option></select></div><div className="field"><label htmlFor="language">Idioma</label><select id="language" name="language" defaultValue={preferences?.language ?? "pt-BR"}><option value="pt-BR">Português (Brasil)</option><option value="en-US">English</option></select></div><div className="field full"><label htmlFor="homePage">Página inicial</label><select id="homePage" name="homePage" defaultValue={preferences?.homePage ?? "dashboard"}><option value="dashboard">Dashboard</option><option value="projects">Projetos</option><option value="conversations">Conversas</option></select></div></div><div className="form-actions"><Button className="primary"><Save size={16} /> Salvar preferências</Button></div></form></> : null}
        {tab === "sessions" ? <><h2>Dispositivos e sessões</h2><p>Metadados seguros fornecidos pelo gerenciamento de sessão do Connect.</p>{sessions.map((session) => <div className="session-row" key={session.id}><span className="stat-icon"><Laptop size={17} /></span><div><strong>{session.device?.clientName ?? "Dispositivo"}</strong><span>{session.device?.platform ?? "Plataforma desconhecida"} · {session.status} · última atividade {new Date(session.lastActivityAt).toLocaleString("pt-BR")}</span></div></div>)}</> : null}
      </section></div>
    {saved ? <div className="toast" role="status">Configurações salvas</div> : null}
  </>;
}

