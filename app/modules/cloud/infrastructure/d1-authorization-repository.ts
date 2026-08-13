import { AppError, NotFoundError } from "@/app/core/http/errors";
import type { AuthorizationRepository, GrantMutationInput } from "../application/authorization-ports";
import type { CloudGrant, CloudResourceContext, CloudResourceType } from "../domain/authorization";
import { normalizeLegacyRole } from "../domain/authorization";

type GrantRow = Omit<CloudGrant, "inherit" | "role" | "status"> & {
  inherit: number;
  permission: string;
  storedStatus: string;
};

const toGrant = (row: GrantRow): CloudGrant => {
  const role = normalizeLegacyRole(row.permission);
  if (!role) throw new AppError("CLOUD_ACCESS_POLICY_INVALID", "Stored access role is invalid", 500);
  const status = row.revokedAt ? "revoked" : row.expiresAt && Date.parse(row.expiresAt) <= Date.now() ? "expired" : "active";
  const { permission, storedStatus, ...grant } = row;
  void permission;
  void storedStatus;
  return { ...grant, role, inherit: Boolean(row.inherit), status };
};

const grantColumns = `s.id,s.cloud_space_id AS cloudSpaceId,s.resource_type AS resourceType,s.resource_id AS resourceId,
  s.grantee_type AS principalType,s.grantee_id AS principalId,COALESCE(u.display_name,g.name,s.grantee_id) AS principalName,
  s.permission,s.effect,s.inherit,s.created_by_user_id AS grantedByUserId,actor.display_name AS grantedByName,
  s.created_at AS createdAt,s.updated_at AS updatedAt,s.expires_at AS expiresAt,s.revoked_at AS revokedAt,s.status AS storedStatus`;
const grantFrom = `FROM cloud_shares s LEFT JOIN user_profiles u ON s.grantee_type='user' AND u.id=s.grantee_id
  LEFT JOIN groups g ON s.grantee_type='group' AND g.id=s.grantee_id JOIN user_profiles actor ON actor.id=s.created_by_user_id`;

export class D1AuthorizationRepository implements AuthorizationRepository {
  constructor(private readonly db: D1Database) {}

  async resource(resourceType: CloudResourceType, resourceId: string): Promise<CloudResourceContext | null> {
    if (resourceType === "file") {
      return this.db.prepare(`SELECT 'file' AS resourceType,lf.id AS resourceId,lf.cloud_space_id AS cloudSpaceId,lf.owner_user_id AS ownerUserId,lf.status,cs.scope_type AS scopeType,cs.scope_id AS scopeId
        FROM logical_files lf JOIN cloud_spaces cs ON cs.id=lf.cloud_space_id WHERE lf.id=?`).bind(resourceId).first<CloudResourceContext>();
    }
    return this.db.prepare(`SELECT 'folder' AS resourceType,cf.id AS resourceId,cf.cloud_space_id AS cloudSpaceId,cf.created_by_user_id AS ownerUserId,cf.status,cs.scope_type AS scopeType,cs.scope_id AS scopeId
      FROM cloud_folders cf JOIN cloud_spaces cs ON cs.id=cf.cloud_space_id WHERE cf.id=?`).bind(resourceId).first<CloudResourceContext>();
  }

  async projectRole(userId:string,projectId:string){
    const row=await this.db.prepare(`SELECT p.owner_user_id ownerId,p.visibility,p.status projectStatus,wm.role workspaceRole,
      (SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) directRole,
      (SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active' LIMIT 1) teamRole
      FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status IN ('active','archived') JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.id=?`).bind(userId,userId,userId,projectId).first<{ownerId:string;visibility:string;projectStatus:string;workspaceRole:string;directRole:string|null;teamRole:string|null}>();
    if(!row)return null;
    let role:null|'manager'|'editor'|'contributor'|'viewer'=null;
    if(row.ownerId===userId||['owner','administrator'].includes(row.workspaceRole)||row.directRole==='project_manager'||row.teamRole==='project_manager')role='manager';
    else {const assigned=row.directRole??row.teamRole;if(assigned==='editor')role='editor';else if(assigned==='contributor')role='contributor';else if(assigned==='viewer'||['workspace','organization','public'].includes(row.visibility))role='viewer';}
    if(!role)return null;
    return row.projectStatus==='archived'?'viewer':role;
  }

  async applicableGrants(userId: string, resource: CloudResourceContext): Promise<CloudGrant[]> {
    const anchor = resource.resourceType === "file"
      ? "SELECT folder_id AS id FROM logical_files WHERE id=? AND cloud_space_id=?"
      : "SELECT parent_folder_id AS id FROM cloud_folders WHERE id=? AND cloud_space_id=?";
    const sql = `WITH RECURSIVE ancestors(id) AS (${anchor} UNION ALL
      SELECT f.parent_folder_id FROM cloud_folders f JOIN ancestors a ON f.id=a.id
      WHERE f.cloud_space_id=? AND f.parent_folder_id IS NOT NULL)
      SELECT ${grantColumns},CASE WHEN s.resource_type=? AND s.resource_id=? THEN 'direct' ELSE 'inherited' END AS source
      ${grantFrom}
      WHERE s.cloud_space_id=? AND s.status='active' AND s.revoked_at IS NULL AND (s.expires_at IS NULL OR s.expires_at>?)
      AND ((s.resource_type=? AND s.resource_id=?) OR (s.resource_type='folder' AND s.inherit=1 AND s.resource_id IN (SELECT id FROM ancestors WHERE id IS NOT NULL)))
      AND ((s.grantee_type='user' AND s.grantee_id=?) OR (s.grantee_type='group' AND EXISTS(
        SELECT 1 FROM group_memberships gm JOIN groups active_group ON active_group.id=gm.group_id
        WHERE gm.group_id=s.grantee_id AND gm.user_id=? AND gm.status='active' AND active_group.status='active')))`;
    const rows = await this.db.prepare(sql).bind(
      resource.resourceId, resource.cloudSpaceId, resource.cloudSpaceId,
      resource.resourceType, resource.resourceId, resource.cloudSpaceId, new Date().toISOString(),
      resource.resourceType, resource.resourceId, userId, userId,
    ).all<GrantRow>();
    return rows.results.map(toGrant);
  }

  async exactDeniedResourceIds(userId: string, resources: Array<{ resourceType: CloudResourceType; resourceId: string }>) {
    if (!resources.length) return new Set<string>();
    const predicates = resources.map(() => "(s.resource_type=? AND s.resource_id=?)").join(" OR ");
    const resourceBindings = resources.flatMap(resource => [resource.resourceType, resource.resourceId]);
    const rows = await this.db.prepare(`SELECT s.resource_type AS resourceType,s.resource_id AS resourceId FROM cloud_shares s
      WHERE s.effect='deny' AND s.status='active' AND s.revoked_at IS NULL
      AND (s.expires_at IS NULL OR s.expires_at>?) AND (${predicates})
      AND ((s.grantee_type='user' AND s.grantee_id=?) OR (s.grantee_type='group' AND EXISTS(
        SELECT 1 FROM group_memberships gm JOIN groups g ON g.id=gm.group_id
        WHERE gm.group_id=s.grantee_id AND gm.user_id=? AND gm.status='active' AND g.status='active')))`)
      .bind(new Date().toISOString(), ...resourceBindings, userId, userId)
      .all<{ resourceType: CloudResourceType; resourceId: string }>();
    return new Set(rows.results.map(row => `${row.resourceType}:${row.resourceId}`));
  }

  async validatePrincipal(actorUserId: string, principalType: GrantMutationInput["principalType"], principalId: string) {
    if (principalType === "user") {
      if (!(await this.db.prepare("SELECT id FROM user_profiles WHERE id=? AND status='active'").bind(principalId).first())) throw new NotFoundError("Share recipient");
      return;
    }
    if (principalType === "group") {
      const group = await this.db.prepare(`SELECT g.id FROM groups g JOIN group_memberships gm ON gm.group_id=g.id
        WHERE g.id=? AND g.status='active' AND gm.user_id=? AND gm.status='active'`).bind(principalId, actorUserId).first();
      if (!group) throw new NotFoundError("Share group");
      return;
    }
    throw new AppError("PRINCIPAL_NOT_SUPPORTED", "This principal type is not active", 422);
  }

  async createGrant(actorUserId: string, input: GrantMutationInput, resource: CloudResourceContext, correlationId: string) {
    const now = new Date().toISOString();
    const current = await this.db.prepare(`SELECT id FROM cloud_shares WHERE cloud_space_id=? AND resource_type=? AND resource_id=?
      AND grantee_type=? AND grantee_id=? AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1`)
      .bind(resource.cloudSpaceId, input.resourceType, input.resourceId, input.principalType, input.principalId).first<{ id: string }>();
    if (current) {
      return this.updateGrant(actorUserId, current.id, { role: input.role, effect: input.effect, inherit: input.inherit, expiresAt: input.expiresAt }, correlationId);
    }
    const id = crypto.randomUUID();
    await this.db.batch([
      this.db.prepare(`INSERT INTO cloud_shares (id,cloud_space_id,resource_type,resource_id,grantee_type,grantee_id,permission,effect,inherit,status,source,expires_at,created_by_user_id,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,'active','direct',?,?,?,?)`).bind(id, resource.cloudSpaceId, input.resourceType, input.resourceId, input.principalType, input.principalId, input.role, input.effect ?? "allow", input.inherit === false ? 0 : 1, input.expiresAt ?? null, actorUserId, now, now),
      this.audit(actorUserId, "cloud.access.granted", id, correlationId, { cloudSpaceId: resource.cloudSpaceId, resourceType: input.resourceType, resourceId: input.resourceId, principalType: input.principalType, principalId: input.principalId, role: input.role, effect: input.effect ?? "allow" }),
      this.change(resource, "access_granted", now),
    ]);
    return (await this.grant(id))!;
  }

  async grant(grantId: string) {
    const row = await this.db.prepare(`SELECT ${grantColumns},'direct' AS source ${grantFrom} WHERE s.id=?`).bind(grantId).first<GrantRow>();
    return row ? toGrant(row) : null;
  }

  async updateGrant(actorUserId: string, grantId: string, input: Partial<Pick<GrantMutationInput, "role" | "effect" | "inherit" | "expiresAt">>, correlationId: string) {
    const current = await this.grant(grantId);
    if (!current || current.revokedAt) throw new NotFoundError("Cloud grant");
    const now = new Date().toISOString();
    const result = await this.db.prepare(`UPDATE cloud_shares SET permission=COALESCE(?,permission),effect=COALESCE(?,effect),inherit=COALESCE(?,inherit),
      expires_at=?,updated_at=? WHERE id=? AND revoked_at IS NULL`).bind(input.role ?? null, input.effect ?? null, input.inherit === undefined ? null : input.inherit ? 1 : 0, input.expiresAt === undefined ? current.expiresAt : input.expiresAt, now, grantId).run();
    if (Number(result.meta.changes) !== 1) throw new NotFoundError("Cloud grant");
    const resource = (await this.resource(current.resourceType, current.resourceId))!;
    await this.db.batch([
      this.audit(actorUserId, "cloud.access.changed", grantId, correlationId, { cloudSpaceId: current.cloudSpaceId, role: input.role ?? current.role, effect: input.effect ?? current.effect }),
      this.change(resource, "access_changed", now),
    ]);
    return (await this.grant(grantId))!;
  }

  async revokeGrant(actorUserId: string, grantId: string, correlationId: string) {
    const current = await this.grant(grantId);
    if (!current || current.revokedAt) throw new NotFoundError("Cloud grant");
    const now = new Date().toISOString();
    const result = await this.db.prepare("UPDATE cloud_shares SET status='revoked',revoked_at=?,revoked_by_user_id=?,updated_at=? WHERE id=? AND revoked_at IS NULL")
      .bind(now, actorUserId, now, grantId).run();
    if (Number(result.meta.changes) !== 1) throw new NotFoundError("Cloud grant");
    const resource = (await this.resource(current.resourceType, current.resourceId))!;
    await this.db.batch([
      this.audit(actorUserId, "cloud.access.revoked", grantId, correlationId, { cloudSpaceId: current.cloudSpaceId, resourceType: current.resourceType, resourceId: current.resourceId }),
      this.change(resource, "access_revoked", now),
    ]);
  }

  async listResourceGrants(resource: CloudResourceContext) {
    const rows = await this.db.prepare(`SELECT ${grantColumns},'direct' AS source ${grantFrom} WHERE s.cloud_space_id=? AND s.resource_type=? AND s.resource_id=? ORDER BY s.created_at DESC`)
      .bind(resource.cloudSpaceId, resource.resourceType, resource.resourceId).all<GrantRow>();
    return rows.results.map(toGrant);
  }

  async listShared(userId: string, direction: "with_me" | "by_me") {
    const now = new Date().toISOString();
    const predicate = direction === "by_me"
      ? "s.created_by_user_id=?"
      : `s.effect='allow' AND ((s.grantee_type='user' AND s.grantee_id=?) OR (s.grantee_type='group' AND EXISTS(
          SELECT 1 FROM group_memberships gm WHERE gm.group_id=s.grantee_id AND gm.user_id=? AND gm.status='active')))`;
    const bindings = direction === "by_me" ? [userId, now] : [userId, userId, now];
    const rows = await this.db.prepare(`SELECT s.id AS grantId,s.resource_type AS resourceType,s.resource_id AS resourceId,s.permission AS role,s.effect,s.inherit,
      s.grantee_type AS principalType,s.grantee_id AS principalId,COALESCE(u.display_name,g.name,s.grantee_id) AS principalName,
      COALESCE(lf.display_name,cf.name) AS resourceName,owner.display_name AS ownerName,s.expires_at AS expiresAt,s.created_at AS createdAt
      FROM cloud_shares s LEFT JOIN logical_files lf ON s.resource_type='file' AND lf.id=s.resource_id AND lf.status='active'
      LEFT JOIN cloud_folders cf ON s.resource_type='folder' AND cf.id=s.resource_id AND cf.status='active'
      LEFT JOIN user_profiles u ON s.grantee_type='user' AND u.id=s.grantee_id LEFT JOIN groups g ON s.grantee_type='group' AND g.id=s.grantee_id
      JOIN cloud_spaces cs ON cs.id=s.cloud_space_id JOIN user_profiles owner ON owner.id=cs.scope_id
      WHERE ${predicate} AND s.status='active' AND s.revoked_at IS NULL AND (s.expires_at IS NULL OR s.expires_at>?)
      AND COALESCE(lf.id,cf.id) IS NOT NULL ORDER BY s.created_at DESC`).bind(...bindings).all<Record<string, unknown>>();
    return rows.results;
  }

  private audit(actorId: string, action: string, resourceId: string, correlationId: string, context: Record<string, unknown>) {
    return this.db.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      VALUES (?,?,?,'cloud_grant',?,'success',?,'cloud-authorization',?,?)`)
      .bind(crypto.randomUUID(), actorId, action, resourceId, correlationId, JSON.stringify(context), new Date().toISOString());
  }

  private change(resource: CloudResourceContext, changeType: string, occurredAt: string) {
    if (resource.resourceType === "file") {
      return this.db.prepare(`INSERT INTO cloud_change_feed (cloud_space_id,file_id,change_type,revision_id,logical_version,checksum_sha256,payload_json,occurred_at)
        SELECT cloud_space_id,id,?,current_revision_id,version,checksum_sha256,json_object('authorizationChanged',1),? FROM logical_files WHERE id=? AND cloud_space_id=?`)
        .bind(changeType, occurredAt, resource.resourceId, resource.cloudSpaceId);
    }
    return this.db.prepare(`INSERT INTO cloud_change_feed (cloud_space_id,file_id,change_type,revision_id,logical_version,checksum_sha256,payload_json,occurred_at)
      WITH RECURSIVE descendants(id) AS (SELECT ? UNION ALL SELECT f.id FROM cloud_folders f JOIN descendants d ON f.parent_folder_id=d.id WHERE f.cloud_space_id=?)
      SELECT lf.cloud_space_id,lf.id,?,lf.current_revision_id,lf.version,lf.checksum_sha256,json_object('authorizationChanged',1),?
      FROM logical_files lf WHERE lf.cloud_space_id=? AND lf.folder_id IN (SELECT id FROM descendants)`)
      .bind(resource.resourceId, resource.cloudSpaceId, changeType, occurredAt, resource.cloudSpaceId);
  }
}
