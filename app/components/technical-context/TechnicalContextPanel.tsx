"use client";
import {
  ChevronRight,
  ClipboardCheck,
  Paperclip,
  Plus,
  Send,
  Wrench,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "@/app/components/ui/Button";
import { TechnicalReviewsPanel } from "./TechnicalReviewsPanel";
import { OpenInNexactCadButton } from "@/app/components/cad/OpenInNexactCadButton";

type Cap =
  | "VIEW_TECHNICAL_CONTEXT"
  | "VIEW_TECHNICAL_ITEM"
  | "CREATE_TECHNICAL_ITEM"
  | "EDIT_TECHNICAL_ITEM"
  | "RESPOND_TECHNICAL_ITEM"
  | "ASSIGN_TECHNICAL_ITEM"
  | "CHANGE_PRIORITY"
  | "CHANGE_DUE_DATE"
  | "CHANGE_TECHNICAL_STATUS"
  | "RESOLVE_TECHNICAL_ITEM"
  | "REOPEN_TECHNICAL_ITEM"
  | "ARCHIVE_TECHNICAL_ITEM";
type Attachment = {
  id: string;
  fileId: string;
  displayName: string;
  sizeBytes: number;
  downloadHref: string;
};
type Response = {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  version: number;
  createdAt: string;
  editedAt: string | null;
  mentions: { userId: string; displayName: string }[];
  attachments: Attachment[];
};
type Context = {
  id: string;
  name: string;
  description: string;
  openItems: number;
  capabilities: Cap[];
};
type Item = {
  id: string;
  number: string;
  title: string;
  description: string;
  type: string;
  priority: string;
  status: string;
  assigneeName: string | null;
  assigneeAvailable: boolean;
  dueAt: string | null;
  overdue: boolean;
  resourceLabel: string;
  resourceType: string;
  resourceVersion: number | null;
  version: number;
  capabilities: Cap[];
  responses?: Response[];
  attachments?: Attachment[];
  history?: Array<{
    id: string;
    action: string;
    occurredAt: string;
    reason: string | null;
  }>;
};
type Participant = { id: string; displayName: string };
type FileChoice = {
  id: string;
  name: string;
  sizeBytes: number;
  currentVersionId?: string | null;
  contentVersionNumber?: number | null;
};
const typeLabel: Record<string, string> = {
  comment: "Comentário",
  issue: "Pendência",
  request: "Solicitação",
  review: "Revisão",
};
const priorityLabel: Record<string, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  critical: "Crítica",
};
const statusLabel: Record<string, string> = {
  open: "Aberto",
  in_progress: "Em andamento",
  answered: "Respondido",
  resolved: "Resolvido",
  reopened: "Reaberto",
  closed: "Fechado",
  cancelled: "Cancelado",
};
const terminal = new Set(["resolved", "closed", "cancelled"]);

export function TechnicalContextPanel({ projectId }: { projectId: string }) {
  const detailDialogRef = useRef<HTMLElement>(null);
  const detailTriggerRef = useRef<HTMLElement | null>(null);
  const [contexts, setContexts] = useState<Context[]>([]),
    [selected, setSelected] = useState<Context | null>(null),
    [items, setItems] = useState<Item[]>([]),
    [detail, setDetail] = useState<Item | null>(null),
    [participants, setParticipants] = useState<Participant[]>([]),
    [files, setFiles] = useState<FileChoice[]>([]),
    [currentUserId, setCurrentUserId] = useState(""),
    [projectCapabilities, setProjectCapabilities] = useState<Cap[]>([]),
    [creatingContext, setCreatingContext] = useState(false),
    [creatingItem, setCreatingItem] = useState(false),
    [editingItem, setEditingItem] = useState(false),
    [error, setError] = useState(""),
    [filters, setFilters] = useState({
      type: "",
      status: "",
      priority: "",
      sort: "updated",
    });
  const loadContexts = useCallback(
    () =>
      api<{ data: { contexts: Context[]; capabilities: Cap[] } }>(
        `/api/v1/projects/${projectId}/technical-contexts`,
      )
        .then((r) => {
          setContexts(r.data.contexts);
          setProjectCapabilities(r.data.capabilities);
          setSelected(
            (current) =>
              r.data.contexts.find((x) => x.id === current?.id) ??
              r.data.contexts[0] ??
              null,
          );
        })
        .catch(() => setError("O Contexto Técnico não pôde ser carregado.")),
    [projectId],
  );
  useEffect(() => {
    void loadContexts();
    void api<{
      data: {
        currentUserId: string;
        recentFiles: FileChoice[];
        technicalParticipants: Participant[];
      };
    }>(`/api/v1/projects/${projectId}/context`)
      .then((r) => {
        setCurrentUserId(r.data.currentUserId);
        setFiles(r.data.recentFiles);
        setParticipants(r.data.technicalParticipants);
      })
      .catch(() => undefined);
  }, [loadContexts, projectId]);
  const loadItems = useCallback(() => {
    if (!selected) return Promise.resolve();
    const q = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    return api<{ data: { items: Item[] } }>(
      `/api/v1/technical-contexts/${selected.id}/items?${q}`,
    )
      .then((r) => setItems(r.data.items))
      .catch(() => setError("Os itens técnicos não puderam ser carregados."));
  }, [selected, filters]);
  useEffect(() => {
    void loadItems();
  }, [loadItems]);
  useEffect(() => {
    if (detail) detailDialogRef.current?.focus();
  }, [detail]);
  async function openItem(id: string) {
    if (document.activeElement instanceof HTMLElement) {
      detailTriggerRef.current = document.activeElement;
    }
    try {
      const r = await api<{ data: { item: Item } }>(
        `/api/v1/technical-items/${id}`,
      );
      setDetail(r.data.item);
    } catch {
      setError("Item técnico não encontrado ou sem autorização.");
    }
  }
  function closeDetail() {
    setDetail(null);
    requestAnimationFrame(() => detailTriggerRef.current?.focus());
  }
  async function refreshDetail(id: string) {
    await openItem(id);
    await loadItems();
    await loadContexts();
  }
  async function createContext(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await api(`/api/v1/projects/${projectId}/technical-contexts`, {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
        }),
      });
      setCreatingContext(false);
      await loadContexts();
    } catch {
      setError("Não foi possível criar o contexto técnico.");
    }
  }
  async function createItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = new FormData(e.currentTarget);
    try {
      await api(`/api/v1/technical-contexts/${selected.id}/items`, {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          type: form.get("type"),
          title: form.get("title"),
          description: form.get("description"),
          priority: form.get("priority"),
          assigneeId: form.get("assigneeId") || null,
          dueAt: form.get("dueAt") || null,
          resourceType: "project",
          resourceId: projectId,
        }),
      });
      setCreatingItem(false);
      await loadItems();
      await loadContexts();
    } catch {
      setError("Não foi possível criar o item técnico.");
    }
  }
  async function createResponse(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail) return;
    const element = e.currentTarget,
      form = new FormData(element);
    try {
      await api(`/api/v1/technical-items/${detail.id}/responses`, {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          body: form.get("body"),
          mentionUserIds: form.getAll("mentionUserIds"),
          attachmentFileIds: form.getAll("attachmentFileIds"),
          expectedItemVersion: detail.version,
        }),
      });
      element.reset();
      await refreshDetail(detail.id);
    } catch {
      setError("A resposta não foi salva. Atualize o item e tente novamente.");
    }
  }
  async function updateResponse(response: Response) {
    const body = window.prompt("Editar resposta técnica:", response.body);
    if (!body || body === response.body) return;
    try {
      await api(`/api/v1/technical-responses/${response.id}`, {
        method: "PATCH",
        body: JSON.stringify({ body, expectedVersion: response.version }),
      });
      if (detail) await refreshDetail(detail.id);
    } catch {
      setError("A resposta foi alterada ou você não possui mais autorização.");
    }
  }
  async function attachToItem(fileId: string) {
    if (!detail) return;
    try {
      await api(`/api/v1/technical-items/${detail.id}/attachments`, {
        method: "POST",
        body: JSON.stringify({ fileId }),
      });
      await refreshDetail(detail.id);
    } catch {
      setError(
        "O arquivo não pertence ao Cloud deste Projeto ou não está acessível.",
      );
    }
  }
  async function updateItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail) return;
    const form = new FormData(e.currentTarget);
    try {
      await api(`/api/v1/technical-items/${detail.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: form.get("title"),
          description: form.get("description"),
          priority: form.get("priority"),
          assigneeId: form.get("assigneeId") || null,
          dueAt: form.get("dueAt") || null,
          expectedVersion: detail.version,
        }),
      });
      setEditingItem(false);
      await refreshDetail(detail.id);
    } catch {
      setError(
        "O item foi alterado por outra pessoa ou a ação não é permitida.",
      );
    }
  }
  async function transition(status: string) {
    if (!detail) return;
    const label = statusLabel[status]?.toLowerCase() ?? status;
    if (!window.confirm(`Confirmar: ${label}?`)) return;
    let reason: null | string = null;
    if (["cancelled", "reopened"].includes(status)) {
      reason = window.prompt(`Informe o motivo para ${label}:`);
      if (!reason) return;
    }
    try {
      await api(`/api/v1/technical-items/${detail.id}/status`, {
        method: "POST",
        body: JSON.stringify({
          status,
          reason,
          expectedVersion: detail.version,
        }),
      });
      await refreshDetail(detail.id);
    } catch {
      setError(
        "Transição inválida, não autorizada ou baseada em versão antiga.",
      );
    }
  }
  const actions = detail
    ? (
        [
          {
            to: "in_progress",
            label: "Iniciar",
            cap: "CHANGE_TECHNICAL_STATUS",
            from: ["open", "answered", "reopened"],
          },
          {
            to:
              detail.type === "issue" || detail.type === "comment"
                ? "resolved"
                : "closed",
            label:
              detail.type === "issue" || detail.type === "comment"
                ? "Resolver"
                : "Fechar",
            cap: "RESOLVE_TECHNICAL_ITEM",
            from: ["open", "in_progress", "answered", "reopened"],
          },
          {
            to: "reopened",
            label: "Reabrir",
            cap: "REOPEN_TECHNICAL_ITEM",
            from: ["resolved", "closed"],
          },
          {
            to: "cancelled",
            label: "Cancelar",
            cap: "CHANGE_TECHNICAL_STATUS",
            from: ["open", "in_progress", "answered", "reopened"],
          },
        ] as const
      ).filter(
        (a) =>
          a.from.includes(detail.status as never) &&
          detail.capabilities.includes(a.cap),
      )
    : [];
  return (
    <section
      className="technical-panel card"
      id="project-technical"
      aria-labelledby="technical-title"
    >
      <header className="technical-head">
        <div>
          <span className="eyebrow">Processo profissional estruturado</span>
          <h2 id="technical-title">
            <Wrench size={19} /> Técnico
          </h2>
          <p>
            Comentários, pendências e solicitações rastreáveis no contexto do
            Projeto.
          </p>
        </div>
        {projectCapabilities.includes("CREATE_TECHNICAL_ITEM") ? (
          <Button onClick={() => setCreatingContext(true)}>
            <Plus size={15} /> Novo contexto
          </Button>
        ) : null}
      </header>
      {error ? (
        <div className="form-error" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Fechar erro">
            <X size={14} />
          </button>
        </div>
      ) : null}
      {!contexts.length ? (
        <div className="technical-empty">
          <ClipboardCheck size={30} />
          <h3>Nenhum contexto técnico</h3>
          <p>
            Crie um contexto para formalizar uma análise, pendência ou
            solicitação.
          </p>
        </div>
      ) : (
        <>
          <nav
            className="technical-context-tabs"
            aria-label="Contextos técnicos"
          >
            {contexts.map((c) => (
              <button
                key={c.id}
                className={selected?.id === c.id ? "active" : ""}
                onClick={() => setSelected(c)}
              >
                <strong>{c.name}</strong>
                <span>{c.openItems} abertos</span>
              </button>
            ))}
          </nav>
          <div className="technical-toolbar">
            <div>
              {(["type", "status", "priority"] as const).map((k) => (
                <select
                  key={k}
                  aria-label={`Filtrar por ${k}`}
                  value={filters[k]}
                  onChange={(e) =>
                    setFilters({ ...filters, [k]: e.target.value })
                  }
                >
                  <option value="">Todos</option>
                  {Object.entries(
                    k === "type"
                      ? typeLabel
                      : k === "status"
                        ? statusLabel
                        : priorityLabel,
                  ).map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ))}
              <select
                aria-label="Ordenar itens"
                value={filters.sort}
                onChange={(e) =>
                  setFilters({ ...filters, sort: e.target.value })
                }
              >
                <option value="updated">Atualização</option>
                <option value="created">Criação</option>
                <option value="due">Prazo</option>
                <option value="priority">Prioridade</option>
              </select>
            </div>
            <Button onClick={() => setCreatingItem(true)}>
              <Plus size={15} /> Novo item
            </Button>
          </div>
          <div className="technical-list">
            {items.map((item) => (
              <button key={item.id} onClick={() => void openItem(item.id)}>
                <span
                  className={`technical-priority priority-${item.priority}`}
                />
                <div>
                  <strong>
                    {item.number} · {item.title}
                  </strong>
                  <span>
                    {typeLabel[item.type]} · {item.resourceLabel}
                  </span>
                </div>
                <div>
                  <small>
                    {item.overdue ? "Vencido · " : ""}
                    {priorityLabel[item.priority]}
                  </small>
                  <b>{statusLabel[item.status]}</b>
                </div>
                <ChevronRight size={16} />
              </button>
            ))}
            {!items.length ? (
              <p className="empty-copy">Nenhum item nesta visão.</p>
            ) : null}
          </div>
        </>
      )}
      {creatingContext ? (
        <div className="modal-backdrop">
          <form
            className="modal technical-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={createContext}
            onKeyDown={(event) => {
              if (event.key === "Escape") setCreatingContext(false);
            }}
          >
            <header>
              <h2>Novo contexto técnico</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCreatingContext(false)}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            <label className="field">
              Nome
              <input
                name="name"
                minLength={2}
                maxLength={100}
                required
                autoFocus
              />
            </label>
            <label className="field">
              Descrição
              <textarea name="description" maxLength={1000} />
            </label>
            <footer>
              <Button
                type="button"
                className="secondary"
                onClick={() => setCreatingContext(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Criar contexto</Button>
            </footer>
          </form>
        </div>
      ) : null}
      {creatingItem && selected ? (
        <div className="modal-backdrop">
          <form
            className="modal technical-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={createItem}
            onKeyDown={(event) => {
              if (event.key === "Escape") setCreatingItem(false);
            }}
          >
            <header>
              <h2>Novo item técnico</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCreatingItem(false)}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            <div className="form-grid">
              <label className="field">
                Tipo
                <select name="type">
                  {Object.entries(typeLabel)
                    .filter(([v]) => v !== "review")
                    .map(([v, l]) => (
                      <option value={v} key={v}>
                        {l}
                      </option>
                    ))}
                </select>
              </label>
              <label className="field">
                Prioridade
                <select name="priority" defaultValue="normal">
                  {Object.entries(priorityLabel).map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field full">
                Título
                <input
                  name="title"
                  minLength={3}
                  maxLength={180}
                  required
                  autoFocus
                />
              </label>
              <label className="field full">
                Descrição
                <textarea name="description" maxLength={8000} />
              </label>
              <label className="field">
                Responsável
                <select name="assigneeId">
                  <option value="">Não atribuído</option>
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
            <footer>
              <Button
                type="button"
                className="secondary"
                onClick={() => setCreatingItem(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Criar item</Button>
            </footer>
          </form>
        </div>
      ) : null}
      {detail ? (
        <div className="modal-backdrop">
          <section
            ref={detailDialogRef}
            className="modal technical-modal technical-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-detail-title"
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeDetail();
            }}
          >
            <header>
              <div>
                <span className="eyebrow">
                  {detail.number} · {typeLabel[detail.type]}
                </span>
                <h2 id="item-detail-title">{detail.title}</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={closeDetail}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            {editingItem ? (
              <form className="technical-edit-form" onSubmit={updateItem}>
                <label className="field">
                  Título
                  <input
                    name="title"
                    defaultValue={detail.title}
                    minLength={3}
                    maxLength={180}
                    required
                  />
                </label>
                <label className="field">
                  Descrição
                  <textarea
                    name="description"
                    defaultValue={detail.description}
                    maxLength={8000}
                  />
                </label>
                <div className="form-grid">
                  <label className="field">
                    Prioridade
                    <select name="priority" defaultValue={detail.priority}>
                      {Object.entries(priorityLabel).map(([v, l]) => (
                        <option value={v} key={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Responsável
                    <select
                      name="assigneeId"
                      defaultValue={
                        detail.assigneeName
                          ? participants.find(
                              (p) => p.displayName === detail.assigneeName,
                            )?.id
                          : ""
                      }
                    >
                      <option value="">Não atribuído</option>
                      {participants.map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.displayName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Prazo
                    <input
                      name="dueAt"
                      type="datetime-local"
                      defaultValue={detail.dueAt?.slice(0, 16) ?? ""}
                    />
                  </label>
                </div>
                <Button type="submit">Salvar alterações</Button>
              </form>
            ) : (
              <p>{detail.description || "Sem descrição."}</p>
            )}
            <dl>
              <div>
                <dt>Status</dt>
                <dd>
                  {statusLabel[detail.status]}
                  {detail.overdue ? " · Vencido" : ""}
                </dd>
              </div>
              <div>
                <dt>Prioridade</dt>
                <dd>{priorityLabel[detail.priority]}</dd>
              </div>
              <div>
                <dt>Responsável</dt>
                <dd>
                  {detail.assigneeName
                    ? `${detail.assigneeName}${detail.assigneeAvailable ? "" : " · acesso revogado"}`
                    : "Não atribuído"}
                </dd>
              </div>
              <div>
                <dt>Referência</dt>
                <dd>
                  {detail.resourceLabel}
                  {detail.resourceVersion
                    ? ` · V${detail.resourceVersion}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt>Prazo</dt>
                <dd>
                  {detail.dueAt
                    ? new Date(detail.dueAt).toLocaleString("pt-BR")
                    : "Não definido"}
                </dd>
              </div>
            </dl>
            <div className="technical-history">
              <h3>Anexos do item</h3>
              {detail.attachments?.map((a) => (
                <a key={a.id} href={a.downloadHref}>
                  {a.displayName}
                </a>
              ))}
              {detail.capabilities.includes("RESPOND_TECHNICAL_ITEM") &&
              !terminal.has(detail.status) &&
              files.length ? (
                <label className="field">
                  <Paperclip size={14} /> Anexar arquivo do Projeto
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) void attachToItem(e.target.value);
                      e.target.value = "";
                    }}
                  >
                    <option value="">Selecionar…</option>
                    {files.map((f) => (
                      <option value={f.id} key={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
            <div className="technical-history">
              <h3>Respostas técnicas</h3>
              {detail.responses?.map((r) => (
                <article key={r.id}>
                  <strong>{r.authorName}</strong>
                  <time>
                    {new Date(r.createdAt).toLocaleString("pt-BR")}
                    {r.editedAt ? " · editada" : ""}
                  </time>
                  <p>{r.body}</p>
                  {r.mentions.length ? (
                    <span>
                      Menções: {r.mentions.map((m) => m.displayName).join(", ")}
                    </span>
                  ) : null}
                  {r.attachments.map((a) => (
                    <a key={a.id} href={a.downloadHref}>
                      {a.displayName}
                    </a>
                  ))}
                  {r.authorId === currentUserId &&
                  !terminal.has(detail.status) ? (
                    <button
                      className="link-button"
                      onClick={() => void updateResponse(r)}
                    >
                      Editar minha resposta
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
            {detail.capabilities.includes("RESPOND_TECHNICAL_ITEM") &&
            !terminal.has(detail.status) ? (
              <form className="technical-edit-form" onSubmit={createResponse}>
                <h3>Responder formalmente</h3>
                <label className="field">
                  Resposta
                  <textarea
                    name="body"
                    minLength={2}
                    maxLength={8000}
                    required
                  />
                </label>
                {participants.length ? (
                  <fieldset>
                    <legend>Mencionar participantes</legend>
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
                ) : null}
                {files.length ? (
                  <fieldset>
                    <legend>Anexar arquivos do Projeto</legend>
                    {files.map((f) => (
                      <label key={f.id}>
                        <input
                          type="checkbox"
                          name="attachmentFileIds"
                          value={f.id}
                        />{" "}
                        {f.name}
                      </label>
                    ))}
                  </fieldset>
                ) : null}
                <Button type="submit">
                  <Send size={14} /> Enviar resposta
                </Button>
              </form>
            ) : null}
            {detail.history?.length ? (
              <div className="technical-history">
                <h3>Histórico técnico</h3>
                {detail.history.map((h) => (
                  <article key={h.id}>
                    <strong>{h.action}</strong>
                    <time>
                      {new Date(h.occurredAt).toLocaleString("pt-BR")}
                    </time>
                    {h.reason ? <span>{h.reason}</span> : null}
                  </article>
                ))}
              </div>
            ) : null}
            <footer>
              {["file","file_version"].includes(detail.resourceType)?<OpenInNexactCadButton intent={{action:"open-technical-item",projectId,technicalItemId:detail.id}}/>:null}
              {detail.capabilities.includes("EDIT_TECHNICAL_ITEM") &&
              !editingItem &&
              !terminal.has(detail.status) ? (
                <Button
                  className="secondary"
                  onClick={() => setEditingItem(true)}
                >
                  Editar item
                </Button>
              ) : null}
              {actions.map((a) => (
                <Button
                  key={a.to}
                  className={
                    a.to === "cancelled"
                      ? "danger"
                      : a.to === "reopened"
                        ? "secondary"
                        : undefined
                  }
                  onClick={() => void transition(a.to)}
                >
                  {a.label}
                </Button>
              ))}
            </footer>
          </section>
        </div>
      ) : null}
      {selected ? (
        <TechnicalReviewsPanel
          contextId={selected.id}
          projectId={projectId}
          currentUserId={currentUserId}
          participants={participants}
          files={files}
          onOpenTechnicalItem={(id) => void openItem(id)}
        />
      ) : null}
    </section>
  );
}
