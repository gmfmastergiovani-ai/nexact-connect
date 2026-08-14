export type SearchType =
  | "people"
  | "conversations"
  | "messages"
  | "groups"
  | "projects"
  | "files"
  | "communities"
  | "channels"
  | "discussions"
  | "community_content"
  | "technical_contexts"
  | "technical_items"
  | "technical_reviews"
  | "technical_decisions";
export interface SearchResult {
  type: SearchType;
  id: string;
  title: string;
  summary: string;
  context: string;
  origin: string;
  date: string | null;
  score: number;
  href: string;
}
export interface SearchQuery {
  term: string;
  userId: string;
  type?: SearchType;
  from?: string;
  cursor?: number;
  limit: number;
}
