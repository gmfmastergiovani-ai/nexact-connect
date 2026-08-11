import type { CloudFile } from "../domain/cloud";
import type { CloudChange, CloudSyncState, CloudSyncView } from "../domain/sync";

export interface CloudSyncConflict { id:string;fileId:string;clientId:string;expectedRevision:string|null;currentRevision:string|null;state:string;strategy:string|null;createdAt:string;resolvedAt:string|null; }

export interface CloudSyncRepository {
  changes(spaceId:string,userId:string,clientId:string,cursor:string|null,limit:number):Promise<{items:CloudChange[];nextCursor:string;hasMore:boolean;serverSequence:number}>;
  states(spaceId:string,userId:string,clientId:string,fileId?:string|null):Promise<CloudSyncView[]>;
  setState(spaceId:string,userId:string,clientId:string,fileId:string,state:CloudSyncState,input:{revisionId?:string|null;checksumSha256?:string|null;lastSequence?:number;errorCode?:string|null;attemptCount?:number;nextRetryAt?:string|null}):Promise<CloudSyncView>;
  conflict(spaceId:string,userId:string,clientId:string,fileId:string,expectedRevision:string|null,currentRevision:string|null,correlationId:string):Promise<CloudSyncConflict>;
  findConflict(spaceId:string,userId:string,id:string):Promise<CloudSyncConflict|null>;
  confirm(spaceId:string,userId:string,clientId:string,fileId:string,revisionId:string,checksumSha256:string,cursor:string|null):Promise<{file:CloudFile;sequence:number}>;
  reconciliationInventory(spaceId:string):Promise<{orphanObjectIds:string[];stuckOperationIds:string[]}>;
}
