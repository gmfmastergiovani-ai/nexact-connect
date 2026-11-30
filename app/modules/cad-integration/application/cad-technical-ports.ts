import type { SearchResult } from "@/app/modules/search/domain/search";
export type CadTechnicalParticipant={id:string;displayName:string};
export interface CadTechnicalSearchFilter {filter(userId:string,scope:{workspaceId?:string;projectId?:string},items:SearchResult[]):Promise<SearchResult[]>}
export interface CadTechnicalProjectionRepository {
  versionIds(fileId:string):Promise<Set<string>>;
  participants(projectId:string):Promise<CadTechnicalParticipant[]>;
  recordSource(actorId:string,action:string,resourceType:string,resourceId:string,projectId:string,correlationId:string):Promise<void>;
}
