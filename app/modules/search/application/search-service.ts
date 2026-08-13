import { ValidationError } from "@/app/core/http/errors";
import type { SearchProvider } from "./ports";
import type { SearchQuery, SearchType } from "../domain/search";
const TYPES = new Set<SearchType>([
  "people",
  "conversations",
  "messages",
  "groups",
  "projects",
  "files",
  "communities",
  "channels",
  "discussions",
  "community_content",
  "technical_items",
]);
export class SearchService {
  constructor(private readonly providers: SearchProvider[]) {}
  async search(input: {
    userId: string;
    q: string;
    type?: string;
    from?: string;
    cursor?: string;
    limit?: number;
  }) {
    const term = input.q.normalize("NFKC").replace(/\s+/g, " ").trim();
    if (term.length < 2 || term.length > 120)
      throw new ValidationError(
        "A pesquisa deve conter entre 2 e 120 caracteres",
      );
    if (
      input.type &&
      input.type !== "all" &&
      !TYPES.has(input.type as SearchType)
    )
      throw new ValidationError("Categoria de pesquisa inválida");
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 30),
      cursor = Math.max(Number(input.cursor ?? 0) || 0, 0);
    if (cursor > 270) throw new ValidationError("Cursor de pesquisa inválido");
    const query: SearchQuery = {
      term,
      userId: input.userId,
      type:
        input.type === "all"
          ? undefined
          : (input.type as SearchType | undefined),
      from: input.from,
      cursor,
      limit,
    };
    const selected = this.providers.filter(
      (provider) => !query.type || provider.type === query.type,
    );
    const groups = await Promise.all(
      selected.map((provider) => provider.search(query)),
    );
    const ranked = groups
      .flat()
      .sort(
        (a, b) =>
          b.score - a.score ||
          (b.date ?? "").localeCompare(a.date ?? "") ||
          a.title.localeCompare(b.title, "pt-BR"),
      );
    const items = ranked.slice(cursor, cursor + limit),
      nextCursor =
        ranked.length > cursor + limit ? String(cursor + limit) : null;
    return {
      query: term,
      items,
      nextCursor,
      groups: Object.fromEntries(
        [...TYPES].map((type) => [
          type,
          items.filter((item) => item.type === type).length,
        ]),
      ),
    };
  }
}
