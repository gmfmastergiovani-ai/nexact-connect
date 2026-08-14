"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRoundCheck,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/app/lib/client-api";

type CenterItem = {
  id: string;
  kind: "technical_item" | "review" | "decision";
  number: string;
  title: string;
  description: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  type: string;
  status: string;
  priority: string | null;
  responsibleName: string | null;
  reviewerName: string | null;
  deciderName: string | null;
  dueAt: string | null;
  overdue: boolean;
  updatedAt: string;
  resourceLabel: string;
  analysedVersion: number | null;
  currentVersion: number | null;
  result: string | null;
  newerVersionPending: boolean;
  href: string;
};
type Center = {
  summary: { myPending: number; awaitingResponse: number; awaitingReview: number; awaitingDecision: number; overdue: number; priority: number };
  items: CenterItem[];
  recentReviews: CenterItem[];
  recentDecisions: CenterItem[];
  nextCursor: string | null;
  partial: { recentReviews: boolean; recentDecisions: boolean };
  performance: { totalMs: number };
};
type WorkCenter = {
  workspace: { id: string; name: string };
  workspaces: { data: Array<{ id: string; name: string }> | null };
  projects: { data: { active: Array<{ id: string; name: string }> } | null };
};

const views = [
  ["all", "Todos"], ["mine", "Meus"], ["pending", "Pendências"],
  ["requests", "Solicitações"], ["reviews", "Revisões"], ["decisions", "Decisões"],
] as const;
const statusLabel = (value: string) => value.replaceAll("_", " ");
const versionText = (item: CenterItem) => {
  if (item.analysedVersion === null) return null;
  if (item.newerVersionPending) return `Versão analisada: V${item.analysedVersion} · versão atual: V${item.currentVersion} ainda sem decisão`;
  return `Versão analisada: V${item.analysedVersion}${item.currentVersion !== null ? ` · atual: V${item.currentVersion}` : ""}`;
};

export function TechnicalCenterPage() {
  const searchParams = useSearchParams();
  const [center, setCenter] = useState<Center | null>(null);
  const [context, setContext] = useState<WorkCenter | null>(null);
  const [scope, setScope] = useState(searchParams.get("scope") ?? "personal");
  const [view, setView] = useState("all");
  const [workspaceId, setWorkspaceId] = useState("");
  const [projectId, setProjectId] = useState(searchParams.get("projectId") ?? "");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("updatedAt");
  const [overdue, setOverdue] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ data: WorkCenter }>("/api/v1/work-center")
      .then(({ data }) => { setContext(data); setWorkspaceId(data.workspace.id); })
      .catch(() => undefined);
  }, []);

  const requestUrl = useMemo(() => {
    const params = new URLSearchParams({ scope, view, sort, direction: sort === "dueAt" ? "asc" : "desc", limit: "30" });
    if (scope === "workspace" && workspaceId) params.set("workspaceId", workspaceId);
    if (scope === "project" && projectId) params.set("projectId", projectId);
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (overdue) params.set("overdue", "true");
    return `/api/v1/technical-center?${params}`;
  }, [scope, view, sort, workspaceId, projectId, type, status, priority, overdue]);

  const load = useCallback(async () => {
    if (scope === "workspace" && !workspaceId || scope === "project" && !projectId) { setCenter(null); setLoading(false); return; }
    setLoading(true); setError("");
    try { setCenter((await api<{ data: Center }>(requestUrl)).data); }
    catch { setError("Não foi possível atualizar a Central Técnica. Nenhum dado protegido foi exposto."); }
    finally { setLoading(false); }
  }, [requestUrl, scope, workspaceId, projectId]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const cards = center ? [
    ["Minhas Pendências", center.summary.myPending, UserRoundCheck],
    ["Aguardando Resposta", center.summary.awaitingResponse, Clock3],
    ["Aguardando Revisão", center.summary.awaitingReview, RefreshCw],
    ["Aguardando Decisão", center.summary.awaitingDecision, CheckCircle2],
    ["Vencidos", center.summary.overdue, AlertTriangle],
  ] as const : [];
  const projects = context?.projects.data?.active ?? [];
  const workspaces = context?.workspaces.data ?? [];

  return <div className="technical-center-page">
    <header className="technical-center-hero">
      <div><span className="eyebrow">Contexto Técnico · Fase 06</span><h1>Central Técnica</h1><p>Pendências, revisões e decisões reunidas conforme seu acesso atual. As contagens representam trabalho acionável, não produtividade.</p></div>
      <div className="technical-trust"><ShieldCheck size={18}/><span>Autorização revalidada em cada consulta</span></div>
    </header>

    <section className="technical-scope card" aria-label="Escopo da Central Técnica">
      <div className="technical-scope-buttons">
        {[['personal','Pessoal'],['workspace','Workspace'],['project','Projeto']].map(([value,label]) => <button type="button" key={value} className={scope===value?'active':''} onClick={()=>{setScope(value);if(value==='project'&&!projectId)setCenter(null);}}>{label}</button>)}
      </div>
      {scope === "workspace" ? <label>Workspace<select value={workspaceId} onChange={event=>setWorkspaceId(event.target.value)}>{workspaces.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></label> : null}
      {scope === "project" ? <label>Projeto<select value={projectId} onChange={event=>setProjectId(event.target.value)}><option value="">Selecione um Projeto</option>{projects.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></label> : null}
    </section>

    {error ? <section className="card technical-center-error" role="alert"><AlertTriangle size={20}/><div><h2>Central temporariamente indisponível</h2><p>{error}</p><button type="button" onClick={()=>void load()}>Tentar novamente</button></div></section> : null}
    {loading && !center ? <section className="technical-center-loading" aria-label="Carregando Central Técnica"><span className="skeleton-line"/><span className="skeleton-line"/><span className="skeleton-line"/></section> : null}
    {!loading && !center && !error ? <section className="card technical-center-empty"><Wrench size={30}/><h2>Selecione um contexto</h2><p>Escolha um Projeto autorizado para carregar sua visão técnica.</p></section> : null}
    {center ? <>
      <section className="technical-center-cards" aria-label="Resumo técnico autorizado">
        {cards.map(([label,count,Icon])=><article key={label} className={label==='Vencidos'&&count?'attention':''}><Icon size={18}/><strong>{count}</strong><span>{label}</span></article>)}
      </section>
      <nav className="technical-center-views" aria-label="Visões técnicas">{views.map(([value,label])=><button type="button" key={value} className={view===value?'active':''} aria-current={view===value?'page':undefined} onClick={()=>setView(value)}>{label}</button>)}</nav>
      <section className="technical-center-filters card" aria-label="Filtros técnicos">
        <span><Filter size={16}/>Filtros</span>
        <label>Tipo<select value={type} onChange={event=>setType(event.target.value)}><option value="">Todos</option><option value="comment">Comentários</option><option value="issue">Pendências</option><option value="request">Solicitações</option><option value="review">Revisões</option><option value="decision">Decisões</option></select></label>
        <label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">Todos</option><option value="open">Aberto</option><option value="in_progress">Em andamento</option><option value="changes_requested">Alterações solicitadas</option><option value="completed">Concluído</option><option value="approved">Aprovado</option><option value="approved_with_comments">Aprovado com ressalvas</option><option value="rejected">Rejeitado</option></select></label>
        <label>Prioridade<select value={priority} onChange={event=>setPriority(event.target.value)}><option value="">Todas</option><option value="critical">Crítica</option><option value="high">Alta</option><option value="normal">Normal</option><option value="low">Baixa</option></select></label>
        <label>Ordenar<select value={sort} onChange={event=>setSort(event.target.value)}><option value="updatedAt">Atualização</option><option value="dueAt">Prazo</option><option value="priority">Prioridade</option><option value="createdAt">Criação</option></select></label>
        <label className="technical-checkbox"><input type="checkbox" checked={overdue} onChange={event=>setOverdue(event.target.checked)}/>Somente vencidos</label>
      </section>

      <div className="technical-center-layout">
        <main className="technical-center-list" aria-live="polite" aria-busy={loading}>
          <header><div><span className="eyebrow">Fila operacional</span><h2>Itens técnicos</h2></div><span>{center.items.length} nesta página</span></header>
          {center.items.map(item=><Link href={item.href} className="technical-center-row card" key={`${item.kind}:${item.id}`}>
            <div className="technical-row-head"><span className={`technical-kind ${item.kind}`}>{item.kind==='technical_item'?statusLabel(item.type):item.kind==='review'?'Revisão':'Decisão'}</span><strong>{item.number}</strong>{item.priority?<span className={`technical-priority ${item.priority}`}>{item.priority}</span>:null}{item.overdue?<span className="technical-overdue">Vencido</span>:null}</div>
            <h3>{item.title}</h3><p>{item.description || item.resourceLabel}</p>
            <div className="technical-row-meta"><span>{item.projectName}</span><span>{statusLabel(item.result ?? item.status)}</span>{item.responsibleName?<span>Responsável: {item.responsibleName}</span>:null}{item.reviewerName?<span>Reviewer: {item.reviewerName}</span>:null}{item.deciderName?<span>Decisor: {item.deciderName}</span>:null}{item.dueAt?<span>Prazo: {new Date(item.dueAt).toLocaleString('pt-BR')}</span>:null}</div>
            {versionText(item)?<small className={item.newerVersionPending?'version-warning':''}>{versionText(item)}</small>:null}
          </Link>)}
          {!center.items.length ? <div className="card technical-center-empty"><Search size={30}/><h3>Nenhum item nesta visão</h3><p>Ajuste os filtros ou selecione outro escopo. Recursos sem autorização permanecem invisíveis.</p></div> : null}
        </main>
        <aside className="technical-center-recent" aria-label="Atividade técnica recente">
          <Recent title="Revisões recentes" items={center.recentReviews} partial={center.partial.recentReviews}/>
          <Recent title="Decisões recentes" items={center.recentDecisions} partial={center.partial.recentDecisions}/>
          <section className="card technical-intelligence-note"><Wrench size={18}/><h3>Sinal técnico objetivo</h3><p>Conclusões e decisões poderão alimentar o NEXACT Work Intelligence no futuro, sem rankings ou interpretação como produtividade humana.</p></section>
        </aside>
      </div>
      <small className="technical-center-metric">Central consolidada em {center.performance.totalMs} ms</small>
    </> : null}
  </div>;
}

function Recent({ title, items, partial }: { title: string; items: CenterItem[]; partial: boolean }) {
  return <section className="card technical-recent-card"><header><h2>{title}</h2></header>{partial?<p className="localized-error">Esta seção não pôde ser atualizada. A fila principal continua disponível.</p>:items.length?<ul>{items.map(item=><li key={item.id}><Link href={item.href}><strong>{item.number} · {item.title}</strong><span>{item.resourceLabel} · {statusLabel(item.result ?? item.status)}</span>{versionText(item)?<small>{versionText(item)}</small>:null}</Link></li>)}</ul>:<p className="work-empty">Nenhum registro recente autorizado.</p>}</section>;
}
