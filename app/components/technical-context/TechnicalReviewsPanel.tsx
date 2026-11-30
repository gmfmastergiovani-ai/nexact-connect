"use client";
import { ClipboardCheck, Plus, RefreshCw, Send, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { api } from "@/app/lib/client-api";
import { TechnicalDecisionsPanel } from "./TechnicalDecisionsPanel";
import { Button } from "@/app/components/ui/Button";
import { OpenInNexactCadButton } from "@/app/components/cad/OpenInNexactCadButton";

type Participant = { id: string; displayName: string };
type FileChoice = {
  id: string;
  name: string;
  sizeBytes: number;
  currentVersionId?: string | null;
  contentVersionNumber?: number | null;
};
type Assignment = {
  id: string;
  reviewerId: string;
  reviewerName: string;
  role: "lead" | "reviewer";
  status: string;
  assignedAt: string;
  available: boolean;
};
type Cycle = {
  id: string;
  sequence: number;
  status: string;
  startedByName: string | null;
  startedAt: string | null;
  completedAt: string | null;
  summary: string;
  presentedFileVersionId: string | null;
  presentedVersionNumber: number | null;
  version: number;
};
type Review = {
  id: string;
  technicalItemId: string;
  number: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  requestedBy: string;
  requestedByName: string;
  leadReviewerId: string | null;
  resourceDisplayName: string;
  originalVersionNumber: number | null;
  currentVersionNumber: number | null;
  currentCycle: number;
  dueAt: string | null;
  overdue: boolean;
  version: number;
  capabilities: string[];
  assignments?: Assignment[];
  cycles?: Cycle[];
  history?: Array<{
    id: string;
    action: string;
    actorName: string;
    reason: string | null;
    occurredAt: string;
  }>;
};
const status: Record<string, string> = {
  draft: "Rascunho",
  requested: "Solicitada",
  in_review: "Em revisao",
  changes_requested: "Alteracoes solicitadas",
  responded: "Respondida",
  completed: "Concluida",
  reopened: "Reaberta",
  cancelled: "Cancelada",
};
const cycleStatus: Record<string, string> = {
  open: "Aberto",
  in_review: "Em revisao",
  waiting_response: "Aguardando resposta",
  completed: "Concluido",
};
const priority: Record<string, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  critical: "Critica",
};

export function TechnicalReviewsPanel({
  contextId,
  projectId,
  currentUserId,
  participants,
  files,
  onOpenTechnicalItem,
}: {
  contextId: string;
  projectId: string;
  currentUserId: string;
  participants: Participant[];
  files: FileChoice[];
  onOpenTechnicalItem: (id: string) => void;
}) {
  const detailDialogRef = useRef<HTMLElement>(null);
  const detailTriggerRef = useRef<HTMLElement | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]),
    [detail, setDetail] = useState<Review | null>(null),
    [itemVersion, setItemVersion] = useState<number | null>(null),
    [creating, setCreating] = useState(false),
    [transitionAction, setTransitionAction] = useState<string | null>(null),
    [filter, setFilter] = useState(""),
    [error, setError] = useState("");
  const load = useCallback(() => {
    const q = filter ? `?status=${filter}` : "";
    return api<{ data: { reviews: Review[] } }>(
      `/api/v1/technical-contexts/${contextId}/reviews${q}`,
    )
      .then((r) => setReviews(r.data.reviews))
      .catch(() =>
        setError("As revisoes tecnicas nao puderam ser carregadas."),
      );
  }, [contextId, filter]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (detail) detailDialogRef.current?.focus();
  }, [detail]);
  async function open(id: string) {
    if (document.activeElement instanceof HTMLElement) {
      detailTriggerRef.current = document.activeElement;
    }
    try {
      const r = await api<{ data: { review: Review } }>(
          `/api/v1/technical-reviews/${id}`,
        ),
        item = await api<{ data: { item: { version: number } } }>(
          `/api/v1/technical-items/${r.data.review.technicalItemId}`,
        );
      setDetail(r.data.review);
      setItemVersion(item.data.item.version);
    } catch {
      setError("Revisao nao encontrada ou sem autorizacao.");
    }
  }
  function closeDetail() {
    setDetail(null);
    requestAnimationFrame(() => detailTriggerRef.current?.focus());
  }
  async function refresh(id: string) {
    await open(id);
    await load();
  }
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      resource = String(form.get("resource")),
      file = files.find((f) => f.id === resource),
      reviewerIds = form.getAll("reviewerIds").map(String),
      lead = String(form.get("leadReviewerId") || "") || null;
    try {
      const r = await api<{ data: { review: Review } }>(
        `/api/v1/technical-contexts/${contextId}/reviews`,
        {
          method: "POST",
          headers: { "idempotency-key": crypto.randomUUID() },
          body: JSON.stringify({
            title: form.get("title"),
            description: form.get("description"),
            priority: form.get("priority"),
            dueAt: form.get("dueAt") || null,
            reviewerIds,
            leadReviewerId: lead,
            resourceType: file ? "file" : "project",
            resourceId: file?.id ?? projectId,
            fileVersionId: file?.currentVersionId ?? null,
          }),
        },
      );
      setCreating(false);
      await load();
      await open(r.data.review.id);
    } catch {
      setError(
        "Nao foi possivel criar a revisao. Para arquivos, uma versao concreta e obrigatoria.",
      );
    }
  }
  async function runTransition(
    action: string,
    reason: string | null = null,
    summary = "",
  ) {
    if (!detail) return;
    try {
      await api(`/api/v1/technical-reviews/${detail.id}/transitions`, {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          action,
          reason,
          summary,
          expectedVersion: detail.version,
        }),
      });
      await refresh(detail.id);
      setTransitionAction(null);
    } catch {
      setError(
        "Transicao recusada por autorizacao, estado ou revisao concorrente.",
      );
    }
  }
  function transition(action: string) {
    if (["request_changes", "complete", "reopen", "cancel"].includes(action))
      setTransitionAction(action);
    else void runTransition(action);
  }
  function submitTransition(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!transitionAction) return;
    const form = new FormData(e.currentTarget);
    void runTransition(
      transitionAction,
      String(form.get("reason") || "") || null,
      String(form.get("summary") || ""),
    );
  }
  async function respond(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail || itemVersion === null) return;
    const form = new FormData(e.currentTarget);
    try {
      await api(`/api/v1/technical-items/${detail.technicalItemId}/responses`, {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          body: form.get("body"),
          mentionUserIds: form.getAll("mentionUserIds"),
          attachmentFileIds: [],
          presentedFileVersionId: form.get("presentedFileVersionId") || null,
          expectedItemVersion: itemVersion,
        }),
      });
      await refresh(detail.id);
    } catch {
      setError(
        "A resposta ou a versao corrigida foi recusada. Atualize a revisao e tente novamente.",
      );
    }
  }
  async function assignReviewers(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail) return;
    const form = new FormData(e.currentTarget);
    try {
      const updated = await api<{ data: { review: Review } }>(
        `/api/v1/technical-reviews/${detail.id}/assignments`,
        {
          method: "PUT",
          body: JSON.stringify({
            reviewerIds: form.getAll("assignedReviewerIds"),
            leadReviewerId: form.get("assignedLeadReviewerId") || null,
            expectedVersion: detail.version,
          }),
        },
      );
      await refresh(updated.data.review.id);
    } catch {
      setError(
        "Os reviewers nao puderam ser atualizados. Recarregue a revisao e tente novamente.",
      );
    }
  }
  const assigned = Boolean(
    detail?.assignments?.some(
      (a) =>
        a.reviewerId === currentUserId && a.status === "active" && a.available,
    ),
  );
  const hasActiveReviewers = Boolean(
    detail?.assignments?.some((a) => a.status === "active" && a.available),
  );
  const actions = detail
    ? [
        ...(detail.status === "draft" &&
        hasActiveReviewers &&
        detail.capabilities.includes("REQUEST_REVIEW")
          ? [{ id: "request", label: "Solicitar revisao" }]
          : []),
        ...(assigned &&
        ["requested", "responded", "reopened"].includes(detail.status)
          ? [{ id: "start", label: `Iniciar Cycle ${detail.currentCycle}` }]
          : []),
        ...(assigned && detail.status === "in_review"
          ? [
              { id: "request_changes", label: "Solicitar alteracoes" },
              { id: "complete", label: "Concluir revisao" },
            ]
          : []),
        ...(detail.status === "completed" &&
        detail.capabilities.includes("REOPEN_REVIEW")
          ? [{ id: "reopen", label: "Reabrir" }]
          : []),
        ...(!["completed", "cancelled"].includes(detail.status)
          ? [{ id: "cancel", label: "Cancelar" }]
          : []),
      ]
    : [];
  return (
    <section className="review-workflow" aria-labelledby="reviews-title">
      <header className="review-head">
        <div>
          <span className="eyebrow">Review nao e Approval</span>
          <h3 id="reviews-title">
            <RefreshCw size={17} /> Revisoes tecnicas
          </h3>
          <p>
            Ciclos formais vinculados ao recurso e a versao efetivamente
            analisada.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={14} /> Nova revisao
        </Button>
      </header>
      {error ? (
        <div className="form-error" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Fechar erro">
            <X size={14} />
          </button>
        </div>
      ) : null}
      <div className="review-toolbar">
        <label>
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(status).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="review-list">
        {reviews.map((r) => (
          <button key={r.id} onClick={() => void open(r.id)}>
            <span>
              <strong>
                {r.number} · {r.title}
              </strong>
              <small>
                {r.resourceDisplayName}
                {r.originalVersionNumber
                  ? ` · V${r.originalVersionNumber}`
                  : ""}
              </small>
            </span>
            <span>
              <b>{status[r.status]}</b>
              <small>
                {r.overdue ? "Vencida · " : ""}Cycle {r.currentCycle || "—"}
              </small>
            </span>
          </button>
        ))}
        {!reviews.length ? (
          <p className="empty-copy">Nenhuma revisao nesta visao.</p>
        ) : null}
      </div>
      {creating ? (
        <div className="modal-backdrop">
          <form
            className="modal technical-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={create}
            onKeyDown={(event) => {
              if (event.key === "Escape") setCreating(false);
            }}
          >
            <header>
              <h2>Nova revisao tecnica</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCreating(false)}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            <div className="form-grid">
              <label className="field full">
                Titulo
                <input
                  name="title"
                  required
                  minLength={3}
                  maxLength={180}
                  autoFocus
                />
              </label>
              <label className="field full">
                Descricao
                <textarea name="description" maxLength={8000} />
              </label>
              <label className="field">
                Objeto
                <select name="resource">
                  <option value={projectId}>Projeto</option>
                  {files
                    .filter((f) => f.currentVersionId)
                    .map((f) => (
                      <option value={f.id} key={f.id}>
                        {f.name}
                        {f.contentVersionNumber
                          ? ` · V${f.contentVersionNumber}`
                          : ""}
                      </option>
                    ))}
                </select>
              </label>
              <label className="field">
                Prioridade
                <select name="priority" defaultValue="normal">
                  {Object.entries(priority).map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Reviewer principal
                <select name="leadReviewerId">
                  <option value="">Nao definido</option>
                  {participants.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.displayName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Prazo
                <input name="dueAt" type="datetime-local" />
              </label>
            </div>
            <fieldset>
              <legend>Reviewers</legend>
              {participants.map((p) => (
                <label key={p.id}>
                  <input type="checkbox" name="reviewerIds" value={p.id} />{" "}
                  {p.displayName}
                </label>
              ))}
            </fieldset>
            <footer>
              <Button
                type="button"
                className="secondary"
                onClick={() => setCreating(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Criar rascunho</Button>
            </footer>
          </form>
        </div>
      ) : null}
      {detail ? (
        <div className="modal-backdrop">
          <section
            ref={detailDialogRef}
            className="modal technical-modal review-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-detail-title"
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeDetail();
            }}
          >
            <header>
              <div>
                <span className="eyebrow">
                  {detail.number} · {status[detail.status]}
                </span>
                <h2 id="review-detail-title">{detail.title}</h2>
              </div>
              <button
                className="icon-button"
                onClick={closeDetail}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            <p>{detail.description || "Sem descricao."}</p>
            <div className="review-version-compare">
              <article>
                <span>Versao analisada</span>
                <strong>
                  {detail.resourceDisplayName}
                  {detail.originalVersionNumber
                    ? ` · V${detail.originalVersionNumber}`
                    : ""}
                </strong>
              </article>
              <article>
                <span>Versao atual</span>
                <strong>
                  {detail.currentVersionNumber
                    ? `V${detail.currentVersionNumber}`
                    : "Nao aplicavel"}
                </strong>
              </article>
            </div>
            <dl>
              <div>
                <dt>Solicitante</dt>
                <dd>{detail.requestedByName}</dd>
              </div>
              <div>
                <dt>Reviewers</dt>
                <dd>
                  {detail.assignments
                    ?.map(
                      (a) =>
                        `${a.reviewerName}${a.available ? "" : " · revogado"}`,
                    )
                    .join(", ") || "Nao atribuidos"}
                </dd>
              </div>
              <div>
                <dt>Prioridade</dt>
                <dd>{priority[detail.priority]}</dd>
              </div>
              <div>
                <dt>Prazo</dt>
                <dd>
                  {detail.dueAt
                    ? new Date(detail.dueAt).toLocaleString("pt-BR")
                    : "Nao definido"}
                </dd>
              </div>
            </dl>
            {detail.capabilities.includes("MANAGE_REVIEWERS") ? (
              <form
                className="review-assignment-form"
                onSubmit={assignReviewers}
              >
                <h3>Gerenciar reviewers</h3>
                <label className="field">
                  Reviewer principal
                  <select
                    name="assignedLeadReviewerId"
                    defaultValue={detail.leadReviewerId ?? ""}
                  >
                    <option value="">Nao definido</option>
                    {participants.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset>
                  <legend>Assignments ativos</legend>
                  {participants.map((p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        name="assignedReviewerIds"
                        value={p.id}
                        defaultChecked={detail.assignments?.some(
                          (a) => a.reviewerId === p.id && a.status === "active",
                        )}
                      />{" "}
                      {p.displayName}
                    </label>
                  ))}
                  {!participants.length ? (
                    <span className="technical-review-note">
                      Adicione outro participante ao Project para atribuir a
                      revisao.
                    </span>
                  ) : null}
                </fieldset>
                <Button type="submit" className="secondary">
                  Salvar reviewers
                </Button>
              </form>
            ) : null}
            <section className="review-cycles">
              <h3>Ciclos</h3>
              {detail.cycles?.map((c) => (
                <article key={c.id}>
                  <div>
                    <strong>Cycle {c.sequence}</strong>
                    <b>{cycleStatus[c.status]}</b>
                  </div>
                  <p>{c.summary || "Sem resumo."}</p>
                  {c.presentedVersionNumber ? (
                    <span>
                      Versao apresentada como correcao: V
                      {c.presentedVersionNumber} — ainda nao aprovada.
                    </span>
                  ) : null}
                </article>
              ))}
            </section>
            <TechnicalDecisionsPanel
              review={detail}
              projectId={projectId}
              currentUserId={currentUserId}
              onChanged={() => refresh(detail.id)}
            />
            {detail.originalVersionNumber?<OpenInNexactCadButton intent={{action:"open-review",projectId,reviewId:detail.id}} label={`Abrir V${detail.originalVersionNumber} no NexactCAD`}/>:null}
            <Button
              className="secondary"
              onClick={() => onOpenTechnicalItem(detail.technicalItemId)}
            >
              <ClipboardCheck size={14} /> Observacoes e respostas
            </Button>
            {detail.status === "changes_requested" &&
            (detail.requestedBy === currentUserId ||
              detail.capabilities.includes("RESPOND_REVIEW")) ? (
              <form className="technical-edit-form" onSubmit={respond}>
                <h3>Responder as alteracoes</h3>
                <label className="field">
                  Resposta
                  <textarea
                    name="body"
                    minLength={2}
                    maxLength={8000}
                    required
                  />
                </label>
                {files.filter((f) => f.currentVersionId).length ? (
                  <label className="field">
                    Versao corrigida apresentada
                    <select name="presentedFileVersionId">
                      <option value="">Sem nova versao</option>
                      {files
                        .filter((f) => f.currentVersionId)
                        .map((f) => (
                          <option
                            value={f.currentVersionId ?? ""}
                            key={f.currentVersionId}
                          >
                            {f.name}
                            {f.contentVersionNumber
                              ? ` · V${f.contentVersionNumber}`
                              : ""}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : null}
                <fieldset>
                  <legend>Mencoes</legend>
                  {participants.map((p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        name="mentionUserIds"
                        value={p.id}
                      />{" "}
                      {p.displayName}
                    </label>
                  ))}
                </fieldset>
                <Button type="submit">
                  <Send size={14} /> Registrar resposta
                </Button>
              </form>
            ) : null}
            {detail.history?.length ? (
              <section className="technical-history">
                <h3>Historico imutavel</h3>
                {detail.history.map((h) => (
                  <article key={h.id}>
                    <strong>
                      {h.actorName} · {h.action}
                    </strong>
                    <time>
                      {new Date(h.occurredAt).toLocaleString("pt-BR")}
                    </time>
                    {h.reason ? <span>{h.reason}</span> : null}
                  </article>
                ))}
              </section>
            ) : null}
            {transitionAction ? (
              <form
                className="review-transition-form"
                onSubmit={submitTransition}
              >
                <h3>
                  Confirmar{" "}
                  {actions.find((a) => a.id === transitionAction)?.label}
                </h3>
                {["request_changes", "reopen", "cancel"].includes(
                  transitionAction,
                ) ? (
                  <label className="field">
                    Motivo tecnico
                    <textarea
                      name="reason"
                      minLength={2}
                      maxLength={1000}
                      required
                    />
                  </label>
                ) : null}
                {["request_changes", "complete"].includes(transitionAction) ? (
                  <label className="field">
                    Resumo do ciclo
                    <textarea name="summary" maxLength={2000} />
                  </label>
                ) : null}
                <div className="technical-edit-actions">
                  <Button
                    type="button"
                    className="secondary"
                    onClick={() => setTransitionAction(null)}
                  >
                    Voltar
                  </Button>
                  <Button type="submit">Confirmar transicao</Button>
                </div>
              </form>
            ) : null}
            <footer>
              {actions.map((a) => (
                <Button
                  key={a.id}
                  className={
                    a.id === "cancel"
                      ? "danger"
                      : a.id === "reopen"
                        ? "secondary"
                        : undefined
                  }
                  onClick={() => transition(a.id)}
                >
                  {a.label}
                </Button>
              ))}
            </footer>
          </section>
        </div>
      ) : null}
    </section>
  );
}
