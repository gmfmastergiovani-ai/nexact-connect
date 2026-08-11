import { AppError } from "@/app/core/http/errors";
import type { CloudFile } from "../domain/cloud";
import type { CloudChange, CloudSyncState, CloudSyncView } from "../domain/sync";
import { canTransition } from "../domain/sync";
import type { CloudSyncConflict, CloudSyncRepository } from "../application/sync-ports";

type ChangeRow=Omit<CloudChange,"payload">&{payloadJson:string};
type StateRow=CloudSyncView;
const cursorNotFound=()=>new AppError("CLOUD_SYNC_CURSOR_INVALID","Synchronization cursor was not found",404);

export class D1SyncRepository implements CloudSyncRepository {
  constructor(private readonly db:D1Database){}
  async changes(spaceId:string,userId:string,clientId:string,cursor:string|null,limit:number){
    let sequence=0;
    if(cursor){const found=await this.db.prepare("SELECT last_sequence AS lastSequence FROM cloud_sync_cursors WHERE token=? AND cloud_space_id=? AND user_id=? AND client_id=?").bind(cursor,spaceId,userId,clientId).first<{lastSequence:number}>();if(!found)throw cursorNotFound();sequence=found.lastSequence;}
    const rows=(await this.db.prepare("SELECT sequence,file_id AS fileId,change_type AS type,revision_id AS revisionId,logical_version AS logicalVersion,checksum_sha256 AS checksumSha256,payload_json AS payloadJson,occurred_at AS occurredAt FROM cloud_change_feed WHERE cloud_space_id=? AND sequence>? ORDER BY sequence ASC LIMIT ?").bind(spaceId,sequence,limit+1).all<ChangeRow>()).results;
    const items=rows.slice(0,limit).map(({payloadJson,...row})=>({...row,payload:JSON.parse(payloadJson) as Record<string,unknown>}));
    const lastSequence=items.at(-1)?.sequence??sequence,token=crypto.randomUUID(),now=new Date().toISOString();
    await this.db.prepare("INSERT INTO cloud_sync_cursors (token,cloud_space_id,user_id,client_id,last_sequence,created_at,last_used_at) VALUES (?,?,?,?,?,?,?)").bind(token,spaceId,userId,clientId,lastSequence,now,now).run();
    const maximum=await this.db.prepare("SELECT COALESCE(MAX(sequence),0) AS value FROM cloud_change_feed WHERE cloud_space_id=?").bind(spaceId).first<{value:number}>();
    return{items,nextCursor:token,hasMore:rows.length>limit,serverSequence:maximum?.value??0};
  }
  async states(spaceId:string,userId:string,clientId:string,fileId?:string|null){
    const rows=(await this.db.prepare(`SELECT file_id AS fileId,client_id AS clientId,state,revision_id AS revisionId,checksum_sha256 AS checksumSha256,last_sequence AS lastSequence,last_error_code AS lastErrorCode,attempt_count AS attemptCount,next_retry_at AS nextRetryAt,updated_at AS updatedAt FROM cloud_sync_states WHERE cloud_space_id=? AND user_id=? AND client_id=? ${fileId?"AND file_id=?":""} ORDER BY updated_at DESC LIMIT 100`).bind(...(fileId?[spaceId,userId,clientId,fileId]:[spaceId,userId,clientId])).all<StateRow>()).results;return rows;
  }
  async setState(spaceId:string,userId:string,clientId:string,fileId:string,state:CloudSyncState,input:{revisionId?:string|null;checksumSha256?:string|null;lastSequence?:number;errorCode?:string|null;attemptCount?:number;nextRetryAt?:string|null}){
    const current=await this.db.prepare("SELECT state FROM cloud_sync_states WHERE cloud_space_id=? AND user_id=? AND client_id=? AND file_id=?").bind(spaceId,userId,clientId,fileId).first<{state:CloudSyncState}>();
    if(current&&!canTransition(current.state,state))throw new AppError("CLOUD_SYNC_INVALID_TRANSITION",`Invalid sync transition ${current.state} -> ${state}`,409);
    const now=new Date().toISOString();
    await this.db.prepare("INSERT INTO cloud_sync_states (cloud_space_id,user_id,client_id,file_id,state,revision_id,checksum_sha256,last_sequence,last_error_code,attempt_count,next_retry_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(cloud_space_id,user_id,client_id,file_id) DO UPDATE SET state=excluded.state,revision_id=COALESCE(excluded.revision_id,cloud_sync_states.revision_id),checksum_sha256=COALESCE(excluded.checksum_sha256,cloud_sync_states.checksum_sha256),last_sequence=MAX(cloud_sync_states.last_sequence,excluded.last_sequence),last_error_code=excluded.last_error_code,attempt_count=excluded.attempt_count,next_retry_at=excluded.next_retry_at,updated_at=excluded.updated_at").bind(spaceId,userId,clientId,fileId,state,input.revisionId??null,input.checksumSha256??null,input.lastSequence??0,input.errorCode??null,input.attemptCount??0,input.nextRetryAt??null,now).run();
    return (await this.states(spaceId,userId,clientId,fileId))[0]!;
  }
  async conflict(spaceId:string,userId:string,clientId:string,fileId:string,expectedRevision:string|null,currentRevision:string|null,correlationId:string){const id=crypto.randomUUID(),now=new Date().toISOString();await this.db.batch([this.db.prepare("INSERT INTO cloud_sync_conflicts (id,cloud_space_id,user_id,client_id,file_id,expected_revision,current_revision,state,created_at) VALUES (?,?,?,?,?,?,?,'open',?)").bind(id,spaceId,userId,clientId,fileId,expectedRevision,currentRevision,now),this.db.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?, 'cloud.sync.conflict','cloud_object',?,'failure',?,'cloud-sync',?,?)").bind(crypto.randomUUID(),userId,id,correlationId,JSON.stringify({spaceId,fileId,clientId,expectedRevision,currentRevision}),now)]);return (await this.findConflict(spaceId,userId,id))!;}
  findConflict(spaceId:string,userId:string,id:string){return this.db.prepare("SELECT id,file_id AS fileId,client_id AS clientId,expected_revision AS expectedRevision,current_revision AS currentRevision,state,strategy,created_at AS createdAt,resolved_at AS resolvedAt FROM cloud_sync_conflicts WHERE id=? AND cloud_space_id=? AND user_id=?").bind(id,spaceId,userId).first<CloudSyncConflict>();}
  async confirm(spaceId:string,userId:string,clientId:string,fileId:string,revisionId:string,checksumSha256:string,cursor:string|null){
    const file=await this.db.prepare("SELECT id,owner_user_id AS ownerUserId,display_name AS displayName,mime_type AS mimeType,extension,size_bytes AS sizeBytes,checksum_sha256 AS checksumSha256,folder_id AS folderId,current_object_id AS currentObjectId,current_version_id AS currentVersionId,current_revision_id AS currentRevisionId,content_version_number AS contentVersionNumber,metadata_json AS metadata,status,version,created_at AS createdAt,updated_at AS updatedAt,trashed_at AS trashedAt FROM logical_files WHERE id=? AND cloud_space_id=?").bind(fileId,spaceId).first<CloudFile&{metadata:string}>();if(!file)throw new AppError("NOT_FOUND","Cloud file was not found",404);
    let sequence=0;if(cursor){const found=await this.db.prepare("SELECT last_sequence AS lastSequence FROM cloud_sync_cursors WHERE token=? AND cloud_space_id=? AND user_id=? AND client_id=?").bind(cursor,spaceId,userId,clientId).first<{lastSequence:number}>();if(!found)throw cursorNotFound();sequence=found.lastSequence;}
    if(file.currentRevisionId!==revisionId||file.checksumSha256!==checksumSha256)throw new AppError("CLOUD_SYNC_CONFIRMATION_CONFLICT","The confirmed revision or checksum is no longer current",409,{currentRevisionId:file.currentRevisionId,currentChecksumSha256:file.checksumSha256});
    return{file:{...file,metadata:JSON.parse(file.metadata)},sequence};
  }
  async reconciliationInventory(spaceId:string){const orphanObjectIds=(await this.db.prepare("SELECT o.id FROM cloud_objects o WHERE o.cloud_space_id=? AND o.status='active' AND NOT EXISTS (SELECT 1 FROM cloud_file_versions v WHERE v.object_id=o.id) ORDER BY o.created_at LIMIT 100").bind(spaceId).all<{id:string}>()).results.map(row=>row.id),threshold=new Date(Date.now()-15*60_000).toISOString(),stuckOperationIds=(await this.db.prepare("SELECT id FROM cloud_sync_operations WHERE cloud_space_id=? AND status='processing' AND updated_at<? ORDER BY updated_at LIMIT 100").bind(spaceId,threshold).all<{id:string}>()).results.map(row=>row.id);return{orphanObjectIds,stuckOperationIds};}
}
