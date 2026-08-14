"use client";
import Link from "next/link";
import {
  FileText,
  FolderKanban,
  LoaderCircle,
  MessageCircle,
  Search,
  UsersRound,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/app/lib/client-api";
import type {
  SearchResult,
  SearchType,
} from "@/app/modules/search/domain/search";
type Response = { data: { items: SearchResult[]; nextCursor: string | null } };
const filters: ["all" | SearchType, string][] = [
  ["all", "Tudo"],
  ["people", "Pessoas"],
  ["conversations", "Conversas"],
  ["messages", "Mensagens"],
  ["groups", "Grupos"],
  ["projects", "Projetos"],
  ["files", "Arquivos"],
  ["technical_contexts", "Contextos técnicos"],
  ["technical_items", "Itens técnicos"],
  ["technical_reviews", "Revisões técnicas"],
  ["technical_decisions", "Decisões técnicas"],
  ["communities", "Comunidades"],
  ["channels", "Canais"],
  ["discussions", "Discussões"],
  ["community_content", "Conteúdo comunitário"],
];
const icons = {
  people: UsersRound,
  conversations: MessageCircle,
  messages: MessageCircle,
  groups: UsersRound,
  projects: FolderKanban,
  files: FileText,
  technical_items: Wrench,
  technical_contexts: Wrench,
  technical_reviews: Wrench,
  technical_decisions: Wrench,
  communities: UsersRound,
  channels: MessageCircle,
  discussions: FileText,
  community_content: MessageCircle,
};
export function GlobalSearch() {
  const [query, setQuery] = useState(""),
    [type, setType] = useState<"all" | SearchType>("all"),
    [items, setItems] = useState<SearchResult[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const open = query.trim().length >= 2;
  useEffect(() => {
    if (!open) {
      const clear = window.setTimeout(() => {
        setItems([]);
        setCursor(null);
        setError("");
      }, 0);
      return () => window.clearTimeout(clear);
    }
    const controller = new AbortController(),
      timer = window.setTimeout(async () => {
        setLoading(true);
        setError("");
        try {
          const { data } = await api<Response>(
            `/api/v1/search?q=${encodeURIComponent(query)}&type=${type}`,
            { signal: controller.signal },
          );
          setItems(data.items);
          setCursor(data.nextCursor);
        } catch (e) {
          if (!controller.signal.aborted)
            setError(e instanceof Error ? e.message : "Falha na pesquisa");
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, type, open]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const grouped = useMemo(
    () =>
      filters
        .slice(1)
        .map(([key, label]) => ({
          key: key as SearchType,
          label,
          items: items.filter((item) => item.type === key),
        }))
        .filter((group) => group.items.length),
    [items],
  );
  async function more() {
    if (!cursor) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await api<Response>(
        `/api/v1/search?q=${encodeURIComponent(query)}&type=${type}&cursor=${cursor}`,
      );
      setItems((current) => [...current, ...data.items]);
      setCursor(data.nextCursor);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Falha ao carregar mais resultados",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="global-search-root">
      <label className="global-search">
        <Search size={18} />
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          role="combobox"
          placeholder="Buscar pessoas, projetos e comunidades"
          aria-label="Buscar na plataforma"
          aria-expanded={open}
          aria-controls="global-search-results"
          aria-autocomplete="list"
        />
        {query ? (
          <button
            type="button"
            aria-label="Limpar pesquisa"
            onClick={() => setQuery("")}
          >
            <X size={15} />
          </button>
        ) : (
          <span className="shortcut">⌘ K</span>
        )}
      </label>
      {open && (
        <>
          <button
            type="button"
            className="search-scrim"
            aria-label="Fechar pesquisa"
            onClick={() => setQuery("")}
          />
          <section
            id="global-search-results"
            className="search-panel"
            aria-label="Resultados da pesquisa"
          >
            <nav aria-label="Filtros de pesquisa">
              {filters.map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={type === value ? "active" : ""}
                  aria-pressed={type === value}
                  onClick={() => setType(value)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="search-results" aria-live="polite">
              {loading && !items.length && (
                <div className="search-state">
                  <LoaderCircle className="spin" />
                  Pesquisando com segurança…
                </div>
              )}
              {error && <div className="search-state error">{error}</div>}
              {!loading && !error && !items.length && (
                <div className="search-state">
                  Nenhum resultado autorizado para “{query}”.
                </div>
              )}
              {grouped.map((group) => (
                <section key={group.key}>
                  <h2>{group.label}</h2>
                  {group.items.map((item) => {
                    const Icon = icons[item.type];
                    return (
                      <Link
                        key={`${item.type}:${item.id}`}
                        href={item.href}
                        onClick={() => setQuery("")}
                      >
                        <span className="search-result-icon">
                          <Icon size={17} />
                        </span>
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.summary}</small>
                          <em>{item.context}</em>
                        </span>
                        <b>{item.score}</b>
                      </Link>
                    );
                  })}
                </section>
              ))}
              {cursor && (
                <button
                  type="button"
                  className="search-more"
                  disabled={loading}
                  onClick={() => void more()}
                >
                  Carregar mais
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
