import type { SearchQuery,SearchResult,SearchType } from "../domain/search";
export interface SearchProvider { readonly type:SearchType; search(query:SearchQuery):Promise<SearchResult[]>; }
