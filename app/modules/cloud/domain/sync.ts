export const SYNC_STATES = ["UNKNOWN","SYNCED","LOCAL_CHANGED","REMOTE_CHANGED","UPLOADING","DOWNLOADING","CONFLICT","FAILED","RETRYING","DELETED"] as const;
export type CloudSyncState = typeof SYNC_STATES[number];

export type CloudChangeType = "created"|"content_changed"|"renamed"|"moved"|"metadata_changed"|"trashed"|"restored"|"deleted";

export interface CloudChange {
  sequence:number;
  fileId:string;
  type:CloudChangeType;
  revisionId:string|null;
  logicalVersion:number;
  checksumSha256:string;
  payload:Record<string,unknown>;
  occurredAt:string;
}

export interface CloudSyncView {
  fileId:string;
  clientId:string;
  state:CloudSyncState;
  revisionId:string|null;
  checksumSha256:string|null;
  lastSequence:number;
  lastErrorCode:string|null;
  attemptCount:number;
  nextRetryAt:string|null;
  updatedAt:string;
}

const transitions:Record<CloudSyncState,ReadonlySet<CloudSyncState>>={
  UNKNOWN:new Set(["LOCAL_CHANGED","REMOTE_CHANGED","UPLOADING","DOWNLOADING","SYNCED","DELETED","FAILED"]),
  SYNCED:new Set(["LOCAL_CHANGED","REMOTE_CHANGED","UPLOADING","DOWNLOADING","CONFLICT","DELETED","FAILED"]),
  LOCAL_CHANGED:new Set(["UPLOADING","CONFLICT","FAILED","DELETED"]),
  REMOTE_CHANGED:new Set(["DOWNLOADING","CONFLICT","FAILED","DELETED"]),
  UPLOADING:new Set(["SYNCED","CONFLICT","FAILED","RETRYING"]),
  DOWNLOADING:new Set(["SYNCED","CONFLICT","FAILED","RETRYING"]),
  CONFLICT:new Set(["LOCAL_CHANGED","REMOTE_CHANGED","SYNCED","FAILED","DELETED"]),
  FAILED:new Set(["RETRYING","LOCAL_CHANGED","REMOTE_CHANGED","SYNCED","DELETED"]),
  RETRYING:new Set(["UPLOADING","DOWNLOADING","SYNCED","CONFLICT","FAILED"]),
  DELETED:new Set(["LOCAL_CHANGED","SYNCED","CONFLICT"]),
};

export function canTransition(from:CloudSyncState,to:CloudSyncState){return from===to||transitions[from].has(to);}

export function retryPolicy(code:string,attempt:number){
  const retryable=new Set(["INTERNAL_ERROR","CLOUD_PROVIDER_UNAVAILABLE","CLOUD_SYNC_IN_PROGRESS","RATE_LIMITED"]);
  if(!retryable.has(code))return{retryable:false,nextRetryAt:null};
  const delay=Math.min(300_000,1_000*2**Math.min(Math.max(attempt-1,0),8));
  const jitter=Math.floor(delay*0.2*Math.random());
  return{retryable:true,nextRetryAt:new Date(Date.now()+delay+jitter).toISOString()};
}
