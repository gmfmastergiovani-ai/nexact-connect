"use client";
import {
  ChevronRight,
  ClipboardCheck,
  Plus,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/app/lib/client-api";
import { Button } from "@/app/components/ui/Button";
type Cap =
  | "VIEW_TECHNICAL_CONTEXT"
  | "CREATE_TECHNICAL_ITEM"
  | "EDIT_TECHNICAL_ITEM"
  | "ASSIGN_TECHNICAL_ITEM"
  | "CHANGE_TECHNICAL_STATUS"
  | "ARCHIVE_TECHNICAL_ITEM";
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
  dueAt: string | null;
  resourceLabel: string;
  resourceVersion: number | null;
  version: number;
  capabilities: Cap[];
  history?: Array<{
    id: string;
    action: string;
    occurredAt: string;
    reason: string | null;
  }>;
};
const typeLabel: Record<string, string> = {
    comment: "Comentário",
    issue: "Pendência",
    request: "Solicitação",
    review: "Revisão",
  },
  priorityLabel: Record<string, string> = {
    low: "Baixa",
    normal: "Normal",
    high: "Alta",
    critical: "Crítica",
  },
  statusLabel: Record<string, string> = {
    open: "Aberto",
    in_progress: "Em andamento",
    closed: "Fechado",
    cancelled: "Cancelado",
  };
export function TechnicalContextPanel({ projectId }: { projectId: string }) {
  const [contexts, setContexts] = useState<Context[]>([]),
    [selected, setSelected] = useState<Context | null>(null),
    [items, setItems] = useState<Item[]>([]),
    [detail, setDetail] = useState<Item | null>(null),
    [editingItem, setEditingItem] = useState(false),
    [creatingContext, setCreatingContext] = useState(false),
    [creatingItem, setCreatingItem] = useState(false),
    [projectCapabilities, setProjectCapabilities] = useState<Cap[]>([]),
    [error, setError] = useState(""),
    [filters, setFilters] = useState({
      type: "",
      status: "",
      priority: "",
      sort: "updated",
    });
  const loadContexts = useCallback(() =>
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
      .catch(() => setError("O Contexto Técnico não pôde ser carregado.")),[projectId]);
  useEffect(() => {
    void loadContexts();
  }, [loadContexts]);
  useEffect(() => {
    if (!selected) {
      return;
    }
    const q = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    api<{ data: { items: Item[] } }>(
      `/api/v1/technical-contexts/${selected.id}/items?${q}`,
    )
      .then((r) => setItems(r.data.items))
      .catch(() => setError("Os itens técnicos não puderam ser carregados."));
  }, [selected, filters]);
  async function createContext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget,
      form = new FormData(element);
    try {
      await api(`/api/v1/projects/${projectId}/technical-contexts`, {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
        }),
      });
      element.reset();
      setCreatingContext(false);
      await loadContexts();
    } catch {
      setError("Não foi possível criar o contexto técnico.");
    }
  }
  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const element = event.currentTarget,
      form = new FormData(element);
    try {
      await api(`/api/v1/technical-contexts/${selected.id}/items`, {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          type: form.get("type"),
          title: form.get("title"),
          description: form.get("description"),
          priority: form.get("priority"),
          dueAt: form.get("dueAt") || null,
          resourceType: "project",
          resourceId: projectId,
        }),
      });
      element.reset();
      setCreatingItem(false);
      setFilters((x) => ({ ...x, sort: "updated" }));
      await loadContexts();
    } catch {
      setError("Não foi possível criar o item técnico.");
    }
  }
  async function openItem(id: string) {
    try {
      const r = await api<{ data: { item: Item } }>(
        `/api/v1/technical-items/${id}`,
      );
      setDetail(r.data.item);
    } catch {
      setError("Item técnico não encontrado ou sem autorização.");
    }
  }
  async function transition(status: string) {
    if (!detail) return;
    let reason: string | null = null;
    if (status === "cancelled") {
      reason = window.prompt("Informe o motivo do cancelamento:");
      if (!reason) return;
    }
    try {
      const r = await api<{ data: { item: Item } }>(
        `/api/v1/technical-items/${detail.id}/status`,
        {
          method: "POST",
          body: JSON.stringify({
            status,
            reason,
            expectedVersion: detail.version,
          }),
        },
      );
      setDetail(r.data.item);
      setItems((xs) =>
        xs.map((x) => (x.id === r.data.item.id ? r.data.item : x)),
      );
      await loadContexts();
    } catch {
      setError("Transição inválida ou item alterado por outra pessoa.");
    }
  }
  async function updateItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail) return;
    const form = new FormData(event.currentTarget);
    try {
      const r = await api<{ data: { item: Item } }>(
        `/api/v1/technical-items/${detail.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: form.get("title"),
            description: form.get("description"),
            priority: form.get("priority"),
            dueAt: form.get("dueAt") || null,
            expectedVersion: detail.version,
          }),
        },
      );
      setDetail(r.data.item);
      setItems((xs) =>
        xs.map((x) => (x.id === r.data.item.id ? r.data.item : x)),
      );
      setEditingItem(false);
    } catch {
      setError("Não foi possível editar: o item pode ter sido alterado por outra pessoa.");
    }
  }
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
            Contextos e itens rastreáveis. Conversas continuam sendo o espaço da
            colaboração cotidiana.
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
            Crie somente quando o Projeto precisar formalizar uma análise,
            pendência, solicitação ou revisão.
          </p>
        </div>
      ) : (
        <>
          <nav
            className="technical-context-tabs"
            aria-label="Contextos técnicos"
          >
            {contexts.map((context) => (
              <button
                key={context.id}
                className={selected?.id === context.id ? "active" : ""}
                onClick={() => setSelected(context)}
              >
                <strong>{context.name}</strong>
                <span>{context.openItems} abertos</span>
              </button>
            ))}
          </nav>
          <div className="technical-toolbar">
            <div>
              <select
                aria-label="Filtrar por tipo"
                value={filters.type}
                onChange={(e) =>
                  setFilters({ ...filters, type: e.target.value })
                }
              >
                <option value="">Todos os tipos</option>
                {Object.entries(typeLabel).map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filtrar por status"
                value={filters.status}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value })
                }
              >
                <option value="">Todos os status</option>
                {Object.entries(statusLabel).map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filtrar por prioridade"
                value={filters.priority}
                onChange={(e) =>
                  setFilters({ ...filters, priority: e.target.value })
                }
              >
                <option value="">Todas as prioridades</option>
                {Object.entries(priorityLabel).map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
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
            {selected?.capabilities.includes("CREATE_TECHNICAL_ITEM") ? (
              <Button onClick={() => setCreatingItem(true)}>
                <Plus size={15} /> Novo item
              </Button>
            ) : null}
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
                  <small>{priorityLabel[item.priority]}</small>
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
        <div className="modal-backdrop" role="presentation">
          <form
            className="modal technical-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="context-create-title"
            onSubmit={createContext}
          >
            <header>
              <div>
                <span className="eyebrow">Projeto</span>
                <h2 id="context-create-title">Novo contexto técnico</h2>
              </div>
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
        <div className="modal-backdrop" role="presentation">
          <form
            className="modal technical-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-create-title"
            onSubmit={createItem}
          >
            <header>
              <div>
                <span className="eyebrow">{selected.name}</span>
                <h2 id="item-create-title">Novo item técnico</h2>
              </div>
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
                  <option value="comment">Comentário</option>
                  <option value="issue">Pendência</option>
                  <option value="request">Solicitação</option>
                  <option value="review">Revisão</option>
                </select>
              </label>
              <label className="field">
                Prioridade
                <select name="priority" defaultValue="normal">
                  <option value="low">Baixa</option>
                  <option value="normal">Normal</option>
                  <option value="high">Alta</option>
                  <option value="critical">Crítica</option>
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
                Prazo
                <input name="dueAt" type="datetime-local" />
              </label>
              <label className="field">
                Referência
                <input value="Projeto atual" readOnly />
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
        <div className="modal-backdrop" role="presentation">
          <section
            className="modal technical-modal technical-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-detail-title"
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
                onClick={() => setDetail(null)}
                aria-label="Fechar"
              >
                <X />
              </button>
            </header>
            {editingItem ? (
              <form className="technical-edit-form" onSubmit={updateItem}>
                <label className="field">
                  Título
                  <input name="title" defaultValue={detail.title} minLength={3} maxLength={180} required autoFocus />
                </label>
                <label className="field">
                  Descrição
                  <textarea name="description" defaultValue={detail.description} maxLength={8000} />
                </label>
                <div className="form-grid">
                  <label className="field">
                    Prioridade
                    <select name="priority" defaultValue={detail.priority}>
                      {Object.entries(priorityLabel).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    Prazo
                    <input name="dueAt" type="datetime-local" defaultValue={detail.dueAt ? detail.dueAt.slice(0, 16) : ""} />
                  </label>
                </div>
                <div className="technical-edit-actions">
                  <Button type="button" className="secondary" onClick={() => setEditingItem(false)}>Cancelar edição</Button>
                  <Button type="submit">Salvar alterações</Button>
                </div>
              </form>
            ) : <p>{detail.description || "Sem descrição."}</p>}
            <dl>
              <div>
                <dt>Status</dt>
                <dd>{statusLabel[detail.status]}</dd>
              </div>
              <div>
                <dt>Prioridade</dt>
                <dd>{priorityLabel[detail.priority]}</dd>
              </div>
              <div>
                <dt>Responsável</dt>
                <dd>{detail.assigneeName || "Não atribuído"}</dd>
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
            {detail.history?.length ? (
              <div className="technical-history">
                <h3>Histórico técnico</h3>
                {detail.history.map((event) => (
                  <article key={event.id}>
                    <strong>{event.action}</strong>
                    <time>
                      {new Date(event.occurredAt).toLocaleString("pt-BR")}
                    </time>
                    {event.reason ? <span>{event.reason}</span> : null}
                  </article>
                ))}
              </div>
            ) : null}
            <footer>
              {detail.capabilities.includes("EDIT_TECHNICAL_ITEM") && !editingItem ? (
                <Button className="secondary" onClick={() => setEditingItem(true)}>Editar</Button>
              ) : null}
              {detail.capabilities.includes("CHANGE_TECHNICAL_STATUS") &&
              detail.status === "open" ? (
                <>
                  <Button onClick={() => void transition("in_progress")}>
                    Iniciar
                  </Button>
                  <Button
                    className="secondary"
                    onClick={() => void transition("closed")}
                  >
                    Fechar
                  </Button>
                  <Button
                    className="danger"
                    onClick={() => void transition("cancelled")}
                  >
                    Cancelar
                  </Button>
                </>
              ) : null}
              {detail.capabilities.includes("CHANGE_TECHNICAL_STATUS") &&
              detail.status === "in_progress" ? (
                <>
                  <Button onClick={() => void transition("closed")}>
                    Fechar
                  </Button>
                  <Button
                    className="secondary"
                    onClick={() => void transition("open")}
                  >
                    Reabrir execução
                  </Button>
                  <Button
                    className="danger"
                    onClick={() => void transition("cancelled")}
                  >
                    Cancelar
                  </Button>
                </>
              ) : null}
            </footer>
          </section>
        </div>
      ) : null}
    </section>
  );
}
