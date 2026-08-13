import type { WorkspaceRepository } from "../application/ports";
import { workspaceSlug, type CreateWorkspaceInput, type UpdateWorkspaceInput, type Workspace, type WorkspaceRole, type WorkspaceStatus, type WorkspaceType } from "../domain/workspace";

type WorkspaceRow = {
  id: string; owner_user_id: string; kind: string; name: string; slug: string; description: string; status: string;
  avatar_url: string | null; language: string; timezone: string; settings_json: string; version: number;
  archived_at: string | null; created_at: string; updated_at: string; membership_role: string; capabilities_json: string;
  active_projects?: number; members?: number; recent_files?: number;
};

function safeJson<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

function toWorkspace(row: WorkspaceRow): Workspace {
  return {
    id: row.id, ownerUserId: row.owner_user_id, type: row.kind as WorkspaceType, name: row.name, slug: row.slug,
    description: row.description, status: row.status as WorkspaceStatus, avatarUrl: row.avatar_url, language: row.language,
    timezone: row.timezone, settings: safeJson(row.settings_json, {}), version: Number(row.version), archivedAt: row.archived_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
    membership: { role: row.membership_role as WorkspaceRole, capabilities: safeJson(row.capabilities_json, []) },
    summary: { activeProjects: Number(row.active_projects ?? 0), members: Number(row.members ?? 1), recentFiles: Number(row.recent_files ?? 0) },
  };
}

function cursor(workspace: Workspace): string { return btoa(JSON.stringify([workspace.updatedAt, workspace.id])); }
function decodeCursor(value?: string): [string, string] | null {
  if (!value) return null;
  try { const parsed = JSON.parse(atob(value)); return Array.isArray(parsed) && parsed.length === 2 && parsed.every((item) => typeof item === "string") ? parsed as [string, string] : null; } catch { return null; }
}

const SELECT_AUTHORIZED = `SELECT w.*,wm.role membership_role,wm.capabilities_json,
  (SELECT COUNT(*) FROM projects p WHERE p.workspace_id=w.id AND p.status='active') active_projects,
  (SELECT COUNT(*) FROM workspace_memberships x WHERE x.workspace_id=w.id AND x.status='active') members,
  (SELECT COUNT(*) FROM logical_files f WHERE json_extract(f.metadata_json,'$.workspaceId')=w.id AND f.status='active') recent_files
  FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id
  WHERE wm.user_id=? AND wm.status='active' AND w.status!='deleted'`;

export class D1WorkspaceRepository implements WorkspaceRepository {
  constructor(private readonly connection: D1Database) {}

  async ensurePersonal(userId: string, correlationId: string): Promise<Workspace> {
    let row = await this.connection.prepare(`${SELECT_AUTHORIZED} AND w.kind='personal' LIMIT 1`).bind(userId).first<WorkspaceRow>();
    if (row) return toWorkspace(row);
    const profile = await this.connection.prepare("SELECT display_name,locale FROM user_profiles WHERE id=?").bind(userId).first<{ display_name: string; locale: string }>();
    const id = crypto.randomUUID(); const now = new Date().toISOString();
    const firstName = profile?.display_name?.trim().split(/\s+/)[0] || "Profissional";
    const name = `Workspace de ${firstName}`; const slug = `${workspaceSlug(name)}-${id.slice(0, 8)}`;
    await this.connection.prepare(`INSERT INTO workspace_contexts (id,owner_user_id,kind,name,slug,description,status,language,timezone,settings_json,metadata_json,version,created_at,updated_at)
      VALUES (?,?, 'personal', ?,?,'','active',?,'America/Sao_Paulo','{}','{}',1,?,?) ON CONFLICT DO NOTHING`)
      .bind(id, userId, name, slug, profile?.locale ?? "pt-BR", now, now).run();
    const created = await this.connection.prepare("SELECT id FROM workspace_contexts WHERE owner_user_id=? AND kind='personal' AND status!='deleted' LIMIT 1").bind(userId).first<{ id: string }>();
    if (!created) throw new Error("Personal workspace provisioning failed");
    const membershipId = crypto.randomUUID();
    await this.connection.batch([
      this.connection.prepare(`INSERT INTO workspace_memberships (id,workspace_id,user_id,role,status,capabilities_json,joined_at,updated_at)
        VALUES (?,?,?,'owner','active','["workspace.view","workspace.edit","workspace.archive","workspace.manage"]',?,?)
        ON CONFLICT(workspace_id,user_id) DO NOTHING`).bind(membershipId, created.id, userId, now, now),
      this.connection.prepare("INSERT INTO workspace_preferences (user_id,active_workspace_id,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO NOTHING").bind(userId, created.id, now),
    ]);
    if (created.id === id) await this.record(userId, "WorkspaceCreated", "workspace.created", id, correlationId, { type: "personal", provisioned: true });
    row = await this.connection.prepare(`${SELECT_AUTHORIZED} AND w.id=? LIMIT 1`).bind(userId, created.id).first<WorkspaceRow>();
    if (!row) throw new Error("Personal workspace membership provisioning failed");
    return toWorkspace(row);
  }

  async create(userId: string, input: CreateWorkspaceInput, correlationId: string): Promise<Workspace> {
    const id = crypto.randomUUID(); const now = new Date().toISOString();
    const slug = `${workspaceSlug(input.name)}-${id.slice(0, 8)}`;
    await this.connection.batch([
      this.connection.prepare(`INSERT INTO workspace_contexts (id,owner_user_id,kind,name,slug,description,status,language,timezone,settings_json,metadata_json,version,created_at,updated_at)
        VALUES (?,?,?,?,?,?,'active',?,?,'{}','{}',1,?,?)`).bind(id,userId,input.type ?? "team",input.name,slug,input.description ?? "",input.language ?? "pt-BR",input.timezone ?? "America/Sao_Paulo",now,now),
      this.connection.prepare(`INSERT INTO workspace_memberships (id,workspace_id,user_id,role,status,capabilities_json,joined_at,updated_at)
        VALUES (?,?,?,'owner','active','["workspace.view","workspace.edit","workspace.archive","workspace.manage"]',?,?)`).bind(crypto.randomUUID(),id,userId,now,now),
      this.connection.prepare("INSERT INTO workspace_preferences (user_id,active_workspace_id,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET active_workspace_id=excluded.active_workspace_id,updated_at=excluded.updated_at").bind(userId,id,now),
    ]);
    await this.record(userId, "WorkspaceCreated", "workspace.created", id, correlationId, { type: input.type ?? "team" });
    return (await this.findAuthorized(id,userId))!;
  }

  async findAuthorized(workspaceId: string, userId: string): Promise<Workspace | null> {
    const row = await this.connection.prepare(`${SELECT_AUTHORIZED} AND w.id=? LIMIT 1`).bind(userId, workspaceId).first<WorkspaceRow>();
    return row ? toWorkspace(row) : null;
  }

  async listAccessible(userId: string, limit: number, encoded?: string) {
    const decoded = decodeCursor(encoded);
    const pagination = decoded ? " AND (w.updated_at<? OR (w.updated_at=? AND w.id<?))" : "";
    const statement = this.connection.prepare(`${SELECT_AUTHORIZED}${pagination} ORDER BY w.updated_at DESC,w.id DESC LIMIT ?`);
    const result = decoded ? await statement.bind(userId,decoded[0],decoded[0],decoded[1],limit+1).all<WorkspaceRow>() : await statement.bind(userId,limit+1).all<WorkspaceRow>();
    const items = result.results.slice(0,limit).map(toWorkspace);
    const preference = await this.connection.prepare("SELECT active_workspace_id FROM workspace_preferences WHERE user_id=?").bind(userId).first<{active_workspace_id:string}>();
    const activeWorkspaceId = items.some(item=>item.id===preference?.active_workspace_id && item.status==="active") ? preference!.active_workspace_id : (items.find(item=>item.status==="active")?.id ?? items[0]?.id ?? "");
    if (activeWorkspaceId && activeWorkspaceId !== preference?.active_workspace_id) await this.connection.prepare("INSERT INTO workspace_preferences (user_id,active_workspace_id,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET active_workspace_id=excluded.active_workspace_id,updated_at=excluded.updated_at").bind(userId,activeWorkspaceId,new Date().toISOString()).run();
    return { items, nextCursor: result.results.length > limit && items.length ? cursor(items[items.length-1]) : null, activeWorkspaceId };
  }

  async update(workspaceId: string, userId: string, patch: UpdateWorkspaceInput, correlationId: string): Promise<Workspace | null> {
    const current = await this.findAuthorized(workspaceId,userId);
    if (!current || current.status !== "active" || !["owner","administrator"].includes(current.membership.role)) return null;
    const fields: string[] = ["updated_at=?","version=version+1"]; const values: unknown[] = [new Date().toISOString()];
    for (const [key,column] of [["name","name"],["description","description"],["avatarUrl","avatar_url"],["language","language"],["timezone","timezone"]] as const) {
      if (patch[key] !== undefined) { fields.push(`${column}=?`); values.push(patch[key]); }
    }
    if (patch.settings !== undefined) { fields.push("settings_json=?"); values.push(JSON.stringify(patch.settings)); }
    values.push(workspaceId);
    await this.connection.prepare(`UPDATE workspace_contexts SET ${fields.join(",")} WHERE id=? AND status='active'`).bind(...values).run();
    await this.record(userId,"WorkspaceUpdated","workspace.updated",workspaceId,correlationId,{ fields: Object.keys(patch) });
    return this.findAuthorized(workspaceId,userId);
  }

  async archive(workspaceId: string, userId: string, correlationId: string): Promise<Workspace | null> {
    const current = await this.findAuthorized(workspaceId,userId);
    if (!current || current.status !== "active" || current.type === "personal" || current.membership.role !== "owner") return null;
    const now = new Date().toISOString();
    await this.connection.prepare("UPDATE workspace_contexts SET status='archived',archived_at=?,updated_at=?,version=version+1 WHERE id=? AND status='active'").bind(now,now,workspaceId).run();
    await this.record(userId,"WorkspaceArchived","workspace.archived",workspaceId,correlationId,{});
    return this.findAuthorized(workspaceId,userId);
  }

  async select(workspaceId: string, userId: string, correlationId: string): Promise<Workspace | null> {
    const workspace = await this.findAuthorized(workspaceId,userId);
    if (!workspace || workspace.status !== "active") return null;
    await this.connection.prepare("INSERT INTO workspace_preferences (user_id,active_workspace_id,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET active_workspace_id=excluded.active_workspace_id,updated_at=excluded.updated_at").bind(userId,workspaceId,new Date().toISOString()).run();
    void correlationId;
    return workspace;
  }

  async countOwnedActive(userId: string): Promise<number> {
    const row = await this.connection.prepare("SELECT COUNT(*) count FROM workspace_contexts WHERE owner_user_id=? AND status='active'").bind(userId).first<{count:number}>();
    return Number(row?.count ?? 0);
  }

  async recordDenied(userId: string, action: string, resourceId: string | null, reason: string, correlationId: string) {
    await this.connection.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,'workspace',?,'denied',?,'connect-api',?,?)")
      .bind(crypto.randomUUID(),userId,action,resourceId,correlationId,JSON.stringify({reason}),new Date().toISOString()).run();
  }

  private async record(actorId:string,eventType:string,action:string,workspaceId:string,correlationId:string,payload:Readonly<Record<string,unknown>>) {
    const now=new Date().toISOString();
    await this.connection.batch([
      this.connection.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,'workspace',?,'success',?,'connect-api',?,?)").bind(crypto.randomUUID(),actorId,action,workspaceId,correlationId,JSON.stringify(payload),now),
      this.connection.prepare("INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) VALUES (?,?,?,?,'workspace',?,?,?,'pending',?)").bind(crypto.randomUUID(),eventType,workspaceId,actorId,workspaceId,JSON.stringify(payload),correlationId,now),
    ]);
  }
}

