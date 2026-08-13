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
    if (contextType === "project") allowed = await this.db.prepare(`SELECT wm.id FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id
      JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active'
      WHERE p.id=? AND p.status!='archived' AND w.status='active' AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS (SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))`).bind(userId, contextId,userId,userId,userId).first();
    if (contextType === "conversation") allowed = await this.db.prepare(`SELECT cp.user_id FROM conversation_participants cp JOIN conversations c ON c.id=cp.conversation_id
      WHERE cp.conversation_id=? AND cp.user_id=? AND cp.archived_at IS NULL AND c.status='active'`).bind(contextId, userId).first();
    if (contextType === "group") allowed = await this.db.prepare(`SELECT gm.id FROM group_memberships gm JOIN groups g ON g.id=gm.group_id
      WHERE gm.group_id=? AND gm.user_id=? AND gm.status='active' AND g.status='active'`).bind(contextId, userId).first();
    if (contextType === "community_message") allowed = await this.db.prepare(`SELECT m.id FROM messages m JOIN community_channels ch ON ch.conversation_id=m.conversation_id JOIN community_memberships cm ON cm.community_id=ch.community_id AND cm.user_id=? WHERE m.id=? AND m.deleted_at IS NULL AND ch.status='active' AND cm.status='active'`).bind(userId, contextId).first();
    if (contextType === "community_discussion") allowed = await this.db.prepare(`SELECT d.id FROM community_discussions d JOIN community_memberships cm ON cm.community_id=d.community_id AND cm.user_id=? WHERE d.id=? AND d.deleted_at IS NULL AND d.status<>'removed' AND cm.status='active'`).bind(userId, contextId).first();
    if (contextType === "community_reply") allowed = await this.db.prepare(`SELECT r.id FROM community_discussion_replies r JOIN community_discussions d ON d.id=r.discussion_id JOIN community_memberships cm ON cm.community_id=d.community_id AND cm.user_id=? WHERE r.id=? AND r.deleted_at IS NULL AND d.deleted_at IS NULL AND cm.status='active'`).bind(userId, contextId).first();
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
    const bindings: unknown[] = [userId,userId,userId,userId,userId,userId,userId,userId,userId];
    let contextFilter = "";
    if (contextType && contextId) { await this.authorizeContext(userId,contextType,contextId); contextFilter=" AND fl.context_type=? AND fl.context_id=?"; bindings.push(contextType,contextId); }
    const result = await this.db.prepare(`${SELECT_FILE} WHERE lf.status='active' AND (
      (fl.context_type='project' AND EXISTS (SELECT 1 FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id WHERE p.id=fl.context_id AND wm.user_id=? AND wm.status='active' AND p.status!='archived' AND w.status='active' AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active') OR EXISTS (SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))))
      OR (fl.context_type='conversation' AND EXISTS (SELECT 1 FROM conversation_participants cp JOIN conversations c ON c.id=cp.conversation_id WHERE cp.conversation_id=fl.context_id AND cp.user_id=? AND cp.archived_at IS NULL AND c.status='active'))
      OR (fl.context_type='group' AND EXISTS (SELECT 1 FROM group_memberships gm JOIN groups g ON g.id=gm.group_id WHERE gm.group_id=fl.context_id AND gm.user_id=? AND gm.status='active' AND g.status='active'))
      OR (fl.context_type='community_message' AND EXISTS (SELECT 1 FROM messages m JOIN community_channels ch ON ch.conversation_id=m.conversation_id JOIN community_memberships cm ON cm.community_id=ch.community_id WHERE m.id=fl.context_id AND cm.user_id=? AND cm.status='active' AND m.deleted_at IS NULL))
      OR (fl.context_type='community_discussion' AND EXISTS (SELECT 1 FROM community_discussions d JOIN community_memberships cm ON cm.community_id=d.community_id WHERE d.id=fl.context_id AND cm.user_id=? AND cm.status='active' AND d.deleted_at IS NULL AND d.status<>'removed'))
      OR (fl.context_type='community_reply' AND EXISTS (SELECT 1 FROM community_discussion_replies r JOIN community_discussions d ON d.id=r.discussion_id JOIN community_memberships cm ON cm.community_id=d.community_id WHERE r.id=fl.context_id AND cm.user_id=? AND cm.status='active' AND r.deleted_at IS NULL AND d.deleted_at IS NULL)))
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
