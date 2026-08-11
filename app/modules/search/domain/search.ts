export type SearchType="people"|"conversations"|"messages"|"groups"|"projects"|"files"|"communities";
export interface SearchResult { type:SearchType; id:string; title:string; summary:string; context:string; origin:string; date:string|null; score:number; href:string; }
export interface SearchQuery { term:string; userId:string; type?:SearchType; from?:string; cursor?:number; limit:number; }
