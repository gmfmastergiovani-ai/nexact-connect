import { ForbiddenError, NotFoundError } from "@/app/core/http/errors";
import type { FileMetadataRepositoryPort } from "../application/ports";
import type { FileContextType, LogicalFileView, ValidatedUpload } from "../domain/file";

const SELECT_FILE = `SELECT lf.id,lf.owner_user_id AS ownerUserId,u.display_name AS ownerName,lf.original_name AS originalName,
  lf.display_name AS displayName,lf.mime_type AS mimeType,lf.extension,lf.size_bytes AS sizeBytes,
  lf.checksum_sha256 AS checksumSha256,lf.storage_provider AS storageProvider,lf.storage_key AS storageKey,
  lf.current_object_id AS currentObjectId,
  fl.context_type AS contextType,fl.context_id AS contextId,lf.created_at AS createdAt
  FROM logical_files lf JOIN user_profiles u ON u.id=lf.owner_user_id
  JOIN file_links fl ON fl.file_id=lf.id AND fl.deleted_at IS NULL`;

export class D1FileRepository implements FileMetadataRepositoryPort {
  constructor(private readonly db: D1Database) {}

  async authorizeContext(userId: string, contextType: FileContextType, contextId: string) {
    let allowed: unknown = null;
    if (contextType === "project") allowed = await this.db.prepare(`SELECT pm.id FROM project_memberships pm JOIN projects p ON p.id=pm.project_id
      WHERE pm.project_id=? AND pm.user_id=? AND pm.status='active' AND p.status='active'`).bind(contextId, userId).first();
    if (contextType === "conversation") allowed = await this.db.prepare(`SELECT cp.user_id FROM conversation_participants cp JOIN conversations c ON c.id=cp.conversation_id
      WHERE cp.conversation_id=? AND cp.user_id=? AND cp.archived_at IS NULL AND c.status='active'`).bind(contextId, userId).first();
    if (contextType === "group") allowed = await this.db.prepare(`SELECT gm.id FROM group_memberships gm JOIN groups g ON g.id=gm.group_id
      WHERE gm.group_id=? AND gm.user_id=? AND gm.status='active' AND g.status='active'`).bind(contextId, userId).first();
    if (!allowed) throw new ForbiddenError();
  }

  async create(userId: string, contextType: FileContextType, contextId: string, upload: ValidatedUpload, object: { id:string; cloudSpaceId:string; provider:string; storageKey:string }, correlationId: string) {
    const id = crypto.randomUUID();
    const versionId = crypto.randomUUID();
    const revisionId = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare(`INSERT INTO logical_files (id,owner_user_id,original_name,display_name,mime_type,extension,size_bytes,checksum_sha256,storage_provider,storage_key,cloud_space_id,current_object_id,current_version_id,current_revision_id,content_version_number,version,metadata_json,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,1,?,?,?)`).bind(id,userId,upload.originalName,upload.displayName,upload.mimeType,upload.extension,upload.bytes.byteLength,upload.checksumSha256,object.provider,object.storageKey,object.cloudSpaceId,object.id,versionId,revisionId,JSON.stringify({classification:"internal"}),now,now),
      this.db.prepare(`INSERT INTO cloud_file_versions (id,revision_id,file_id,object_id,parent_version_id,version_number,size_bytes,checksum_sha256,mime_type,origin,comment,reason,status,metadata_json,created_by_user_id,created_at) VALUES (?,?,?, ?,NULL,1,?,?,?,'connect',NULL,'initial','active','{}',?,?)`)
        .bind(versionId,revisionId,id,object.id,upload.bytes.byteLength,upload.checksumSha256,upload.mimeType,userId,now),
      this.db.prepare(`INSERT INTO file_links (id,file_id,context_type,context_id,created_by_user_id,created_at) VALUES (?,?,?,?,?,?)`)
        .bind(crypto.randomUUID(),id,contextType,contextId,userId,now),
      this.audit(userId,"file.uploaded",id,correlationId,{ contextType, contextId, sizeBytes: upload.bytes.byteLength }),
    ]);
    return (await this.findAuthorized(id,userId))!;
  }

  async list(userId: string, contextType?: FileContextType, contextId?: string) {
    const bindings: unknown[] = [userId,userId,userId];
    let contextFilter = "";
    if (contextType && contextId) { await this.authorizeContext(userId,contextType,contextId); contextFilter=" AND fl.context_type=? AND fl.context_id=?"; bindings.push(contextType,contextId); }
    const result = await this.db.prepare(`${SELECT_FILE} WHERE lf.status='active' AND (
      (fl.context_type='project' AND EXISTS (SELECT 1 FROM project_memberships pm JOIN projects p ON p.id=pm.project_id WHERE pm.project_id=fl.context_id AND pm.user_id=? AND pm.status='active' AND p.status='active'))
      OR (fl.context_type='conversation' AND EXISTS (SELECT 1 FROM conversation_participants cp JOIN conversations c ON c.id=cp.conversation_id WHERE cp.conversation_id=fl.context_id AND cp.user_id=? AND cp.archived_at IS NULL AND c.status='active'))
      OR (fl.context_type='group' AND EXISTS (SELECT 1 FROM group_memberships gm JOIN groups g ON g.id=gm.group_id WHERE gm.group_id=fl.context_id AND gm.user_id=? AND gm.status='active' AND g.status='active')))
      ${contextFilter} ORDER BY lf.created_at DESC LIMIT 100`).bind(...bindings).all<LogicalFileView>();
    return result.results;
  }

  async findAuthorized(fileId: string, userId: string) {
    const files = await this.db.prepare(`${SELECT_FILE} WHERE lf.id=? AND lf.status='active'`).bind(fileId).all<LogicalFileView>();
    for (const file of files.results) {
      try { await this.authorizeContext(userId,file.contextType,file.contextId); return file; } catch { /* try another active link */ }
    }
    return null;
  }

  async softDelete(fileId: string, userId: string, correlationId: string) {
    const file = await this.db.prepare(`${SELECT_FILE} WHERE lf.id=? AND lf.owner_user_id=? AND lf.status='active' LIMIT 1`).bind(fileId,userId).first<LogicalFileView>();
    if (!file) throw new NotFoundError("File");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE logical_files SET status='deleted',deleted_at=?,updated_at=? WHERE id=?").bind(now,now,fileId),
      this.db.prepare("UPDATE file_links SET deleted_at=? WHERE file_id=? AND deleted_at IS NULL").bind(now,fileId),
      this.audit(userId,"file.deleted",fileId,correlationId,{}),
    ]);
    return file;
  }

  async recordDownload(fileId: string, userId: string, correlationId: string) {
    await this.db.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      VALUES (?,?, 'file.downloaded','file',?,'success',?,'connect-api','{}',?)`)
      .bind(crypto.randomUUID(),userId,fileId,correlationId,new Date().toISOString()).run();
  }

  private audit(actorId: string, action: string, resourceId: string, correlationId: string, context: Record<string,unknown>) {
    return this.db.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      VALUES (?,?,?,'file',?,'success',?,'connect-api',?,?)`)
      .bind(crypto.randomUUID(),actorId,action,resourceId,correlationId,JSON.stringify(context),new Date().toISOString());
  }
}
