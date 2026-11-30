"use client";
import Link from "next/link";
import {
  Activity,
  Cloud,
  FileText,
  MessageCircle,
  RefreshCw,
  Search,
  UsersRound,
  Wrench,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/app/lib/client-api";
import { OpenInNexactCadButton } from "@/app/components/cad/OpenInNexactCadButton";
type Hub = {
  context: { cloudRootFolderId: string; conversationId: string };
  recentFiles: Array<{
    id: string;
    name: string;
    extension: string;
    updatedAt: string;
  }>;
  recentMessages: Array<{
    id: string;
    body: string;
    senderName: string;
    conversationId: string;
  }>;
  activity: Array<{
    id: string;
    eventType: string;
    actorName: string;
    occurredAt: string;
  }>;
  team: { memberCount: number };
  reviewSummary: {
    awaitingMyReview: number;
    changesRequested: number;
    overdue: number;
  };
  decisionSummary: {
    awaitingDecision: number;
    approved: number;
    approvedWithComments: number;
    rejected: number;
    newerVersionPending: number;
  };
  performanceMs: number;
};
type SearchItem = {
  id: string;
  title: string;
  summary: string;
  type: string;
  href: string;
};
const label = (value: string) =>
  value.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll(".", " ");
export function ProjectCollaborationHub({ projectId }: { projectId: string }) {
  const [data, setData] = useState<Hub | null>(null),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [results, setResults] = useState<SearchItem[]>([]),
    [searching, setSearching] = useState(false);
  useEffect(() => {
    api<{ data: Hub }>(`/api/v1/projects/${projectId}/context`)
      .then((r) => setData(r.data))
      .catch(() =>
        setError(
          "Não foi possível carregar o contexto colaborativo. As demais informações do Projeto continuam disponíveis.",
        ),
      );
  }, [projectId]);
  async function search(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const response = await api<{ data: { items: SearchItem[] } }>(
        `/api/v1/search?q=${encodeURIComponent(query)}&projectId=${projectId}`,
      );
      setResults(response.data.items);
    } finally {
      setSearching(false);
    }
  }
  if (error)
    return (
      <section className="card project-context-error" role="status">
        <Cloud size={20} />
        <div>
          <h2>Integração temporariamente indisponível</h2>
          <p>{error}</p>
        </div>
      </section>
    );
  if (!data)
    return (
      <section
        className="card project-context-loading"
        aria-label="Carregando ambiente colaborativo"
      >
        <div className="skeleton-line" />
        <div className="skeleton-line" />
      </section>
    );
  return (
    <section
      className="project-collaboration"
      aria-labelledby="project-collaboration-title"
    >
      <div className="project-context-head">
        <div>
          <span className="eyebrow">Ambiente colaborativo</span>
          <h2 id="project-collaboration-title">Trabalho do Projeto</h2>
        </div>
        <form onSubmit={search} className="project-context-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            minLength={2}
            maxLength={120}
            placeholder="Pesquisar neste Projeto"
            aria-label="Pesquisar neste Projeto"
          />
          <button type="submit" disabled={searching}>
            {searching ? "Buscando…" : "Buscar"}
          </button>
        </form>
      </div>
      {results.length ? (
        <div className="card project-search-results" aria-live="polite">
          <h3>Resultados neste Projeto</h3>
          <ul>
            {results.map((item) => (
              <li key={`${item.type}:${item.id}`}>
                <Link href={item.href}>
                  <strong>{item.title}</strong>
                  <span>{item.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <nav className="project-context-tabs" aria-label="Áreas do Projeto">
        <a href="#project-overview">Visão geral</a>
        <Link
          href={`/cloud?folder=${data.context.cloudRootFolderId}&projectId=${projectId}`}
        >
          Arquivos
        </Link>
        <Link
          href={`/conversations?context=${data.context.conversationId}&projectId=${projectId}`}
        >
          Conversas
        </Link>
        <a href="#project-technical">Técnico</a>
        <a href="#project-team">Equipe</a>
        <a href="#project-activity">Atividade</a>
      </nav>
      <div className="project-context-grid" id="project-overview">
        <article className="card">
          <header>
            <FileText size={18} />
            <h3>Arquivos recentes</h3>
            <Link
              href={`/cloud?folder=${data.context.cloudRootFolderId}&projectId=${projectId}`}
            >
              Abrir raiz Cloud
            </Link>
          </header>
          {data.recentFiles.length ? (
            <ul>
              {data.recentFiles.map((file) => (
                <li key={file.id}>
                  <Link href={`/cloud?file=${file.id}&projectId=${projectId}`}>
                    <strong>{file.name}</strong>
                    <span>
                      {file.extension.toUpperCase()} ·{" "}
                      {new Date(file.updatedAt).toLocaleDateString("pt-BR")}
                    </span>
                  </Link>
                  {file.extension.toLowerCase()==="dnx"?<OpenInNexactCadButton intent={{action:"open-file",projectId,fileId:file.id}} label={`Abrir ${file.name} no NexactCAD`}/>:null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-copy">
              Nenhum arquivo no Projeto. Envie o primeiro pela raiz Cloud.
            </p>
          )}
        </article>
        <article className="card">
          <header>
            <MessageCircle size={18} />
            <h3>Conversas recentes</h3>
            <Link
              href={`/conversations?context=${data.context.conversationId}&projectId=${projectId}`}
            >
              Abrir conversa
            </Link>
          </header>
          {data.recentMessages.length ? (
            <ul>
              {data.recentMessages.map((message) => (
                <li key={message.id}>
                  <Link
                    href={`/conversations?context=${message.conversationId}&message=${message.id}&projectId=${projectId}`}
                  >
                    <strong>{message.senderName}</strong>
                    <span>{message.body}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-copy">
              A conversa principal está pronta e ainda não possui mensagens.
            </p>
          )}
        </article>
        <article className="card" id="project-team">
          <header>
            <UsersRound size={18} />
            <h3>Equipe</h3>
            <a href="#project-access">Gerenciar acesso</a>
          </header>
          <p>
            <strong className="project-context-number">
              {data.team.memberCount}
            </strong>{" "}
            participantes com acesso efetivo, direto, por Team ou Workspace.
          </p>
        </article>
        <article className="card" id="project-activity">
          <header>
            <Activity size={18} />
            <h3>Atividade básica</h3>
          </header>
          {data.activity.length ? (
            <ul>
              {data.activity.map((item) => (
                <li key={item.id}>
                  <strong>{item.actorName}</strong>
                  <span>
                    {label(item.eventType)} ·{" "}
                    {new Date(item.occurredAt).toLocaleString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-copy">
              Nenhuma atividade relevante registrada.
            </p>
          )}
        </article>
        <article className="card project-technical-context">
          <header>
            <Wrench size={18} />
            <h3>Contexto técnico</h3>
            <Link href={`/technical?scope=project&projectId=${projectId}`}>Abrir Central</Link>
          </header>
          <p>
            Formalize análises, pendências, solicitações e revisões somente
            quando o trabalho exigir rastreabilidade profissional.
          </p>
        </article>
        <article className="card project-technical-context review-summary-card">
          <header>
            <RefreshCw size={18} />
            <h3>Revisoes</h3>
            <a href="#project-technical">Abrir workflow</a>
          </header>
          <div className="review-summary">
            <span>
              <strong>{data.reviewSummary.awaitingMyReview}</strong>Aguardando
              minha revisao
            </span>
            <span>
              <strong>{data.reviewSummary.changesRequested}</strong>Alteracoes
              solicitadas
            </span>
            <span>
              <strong>{data.reviewSummary.overdue}</strong>Vencidas
            </span>
          </div>
        </article>
        <article className="card project-technical-context review-summary-card">
          <header>
            <RefreshCw size={18} />
            <h3>Decisoes tecnicas</h3>
            <a href="#project-technical">Abrir decisoes</a>
          </header>
          <div className="review-summary">
            <span>
              <strong>{data.decisionSummary.awaitingDecision}</strong>Aguardando
              decisao
            </span>
            <span>
              <strong>{data.decisionSummary.approved}</strong>Aprovadas
            </span>
            <span>
              <strong>{data.decisionSummary.approvedWithComments}</strong>Com
              ressalvas
            </span>
            <span>
              <strong>{data.decisionSummary.rejected}</strong>Rejeitadas
            </span>
          </div>
          {data.decisionSummary.newerVersionPending ? (
            <small>
              {data.decisionSummary.newerVersionPending} com versao posterior
              ainda sem decisao.
            </small>
          ) : null}
        </article>
      </div>
      <small className="project-context-metric">
        Contexto agregado em {data.performanceMs} ms
      </small>
    </section>
  );
}
