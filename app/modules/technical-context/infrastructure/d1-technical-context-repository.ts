import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/app/core/http/errors";
import {
  canTransitionTechnicalItem,
  type TechnicalCapability,
  type TechnicalPriority,
  type TechnicalStatus,
} from "../domain/technical-context";
import { technicalCapabilities } from "../domain/technical-context-policy";
import type {
  CreateTechnicalItem,
  TechnicalContextRepository,
  TechnicalContextView,
  TechnicalItemView,
} from "../application/ports";
type Row = Record<string, unknown>;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const priorityOrder =
  "CASE ti.priority WHEN 'critical' THEN 4 WHEN 'high' THEN 3 WHEN 'normal' THEN 2 ELSE 1 END";
function caps(row: Row): readonly TechnicalCapability[] {
  return technicalCapabilities({
    projectStatus: String(row.projectStatus),
    projectVisibility: String(row.projectVisibility),
    workspaceStatus: String(row.workspaceStatus),
    workspaceRole: String(row.workspaceRole),
    owner: Boolean(row.owner),
    directRole: row.directRole ? String(row.directRole) : null,
    teamRole: row.teamRole ? String(row.teamRole) : null,
  });
}
function contextView(row: Row): TechnicalContextView {
  return {
    id: String(row.id),
    workspaceId: String(row.workspaceId),
    projectId: String(row.projectId),
    name: String(row.name),
    description: String(row.description),
    status: String(row.status),
    createdBy: String(row.createdBy),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    archivedAt: row.archivedAt ? String(row.archivedAt) : null,
    openItems: Number(row.openItems ?? 0),
    capabilities: caps(row),
  };
}
function itemView(row: Row): TechnicalItemView {
  return {
    id: String(row.id),
    technicalContextId: String(row.technicalContextId),
    workspaceId: String(row.workspaceId),
    projectId: String(row.projectId),
    sequence: Number(row.sequence),
    number: String(row.number),
    type: row.type as never,
    title: String(row.title),
    description: String(row.description),
    priority: row.priority as never,
    status: row.status as never,
    assigneeId: row.assigneeId ? String(row.assigneeId) : null,
    assigneeName: row.assigneeName ? String(row.assigneeName) : null,
    createdBy: String(row.createdBy),
    createdByName: String(row.createdByName),
    dueAt: row.dueAt ? String(row.dueAt) : null,
    resourceType: row.resourceType as never,
    resourceId: String(row.resourceId),
    resourceLabel: String(row.resourceLabel ?? "Recurso técnico"),
    resourceVersion:
      row.resourceVersion === null || row.resourceVersion === undefined
        ? null
        : Number(row.resourceVersion),
    version: Number(row.version),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    archivedAt: row.archivedAt ? String(row.archivedAt) : null,
    capabilities: caps(row),
  };
}

const accessSelect = `SELECT p.status projectStatus,p.visibility projectVisibility,w.status workspaceStatus,wm.role workspaceRole,
 CASE WHEN p.owner_user_id=? THEN 1 ELSE 0 END owner,
 (SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) directRole,
 (SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active' LIMIT 1) teamRole
 FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE p.id=? AND w.status!='deleted'`;

export class D1TechnicalContextRepository
  implements TechnicalContextRepository
{
  constructor(private readonly db: D1Database) {}
  private async access(projectId: string, userId: string) {
    const row = await this.db
      .prepare(accessSelect)
      .bind(userId, userId, userId, userId, projectId)
      .first<Row>();
    if (!row) return null;
    return { row, capabilities: caps(row) };
  }
  async capabilities(projectId: string, userId: string) {
    const result = await this.access(projectId, userId);
    if (!result || !result.capabilities.includes("VIEW_TECHNICAL_CONTEXT"))
      throw new NotFoundError("Technical context");
    return result.capabilities;
  }
  private async require(
    projectId: string,
    userId: string,
    capability: TechnicalCapability,
  ) {
    const result = await this.access(projectId, userId);
    if (!result || !result.capabilities.includes(capability))
      throw new NotFoundError("Technical context");
    return result;
  }
  async listContexts(projectId: string, userId: string) {
    await this.require(projectId, userId, "VIEW_TECHNICAL_CONTEXT");
    const rows = await this.db
      .prepare(
        `SELECT tc.id,tc.workspace_id workspaceId,tc.project_id projectId,tc.name,tc.description,tc.status,tc.created_by createdBy,tc.created_at createdAt,tc.updated_at updatedAt,tc.archived_at archivedAt,
  (SELECT COUNT(*) FROM technical_items ti WHERE ti.technical_context_id=tc.id AND ti.archived_at IS NULL AND ti.status IN ('open','in_progress')) openItems,
  a.projectStatus,a.projectVisibility,a.workspaceStatus,a.workspaceRole,a.owner,a.directRole,a.teamRole FROM technical_contexts tc JOIN (${accessSelect}) a ON true WHERE tc.project_id=? AND tc.archived_at IS NULL ORDER BY tc.updated_at DESC`,
      )
      .bind(userId, userId, userId, userId, projectId, projectId)
      .all<Row>();
    return rows.results.map(contextView);
  }
  async createContext(
    projectId: string,
    userId: string,
    input: { name: string; description: string },
    correlationId: string,
  ) {
    await this.require(projectId, userId, "CREATE_TECHNICAL_ITEM");
    const project = await this.db
      .prepare("SELECT workspace_id workspaceId FROM projects WHERE id=?")
      .bind(projectId)
      .first<{ workspaceId: string }>();
    if (!project) return null;
    const id = crypto.randomUUID(),
      now = new Date().toISOString();
    await this.db.batch([
      this.db
        .prepare(
          "INSERT INTO technical_contexts (id,workspace_id,project_id,name,description,status,metadata_json,created_by,created_at,updated_at) VALUES (?,?,?,?,?,'active','{}',?,?,?)",
        )
        .bind(
          id,
          project.workspaceId,
          projectId,
          input.name,
          input.description,
          userId,
          now,
          now,
        ),
      this.db
        .prepare(
          "INSERT INTO technical_context_counters (technical_context_id,next_number,updated_at) VALUES (?,1,?)",
        )
        .bind(id, now),
      this.history(
        null,
        id,
        userId,
        "TechnicalContextCreated",
        null,
        null,
        null,
        now,
      ),
      this.audit(
        userId,
        "technical_context.created",
        "technical_context",
        id,
        correlationId,
        { projectId, workspaceId: project.workspaceId },
      ),
    ]);
    return this.getContext(id, userId);
  }
  async getContext(id: string, userId: string) {
    if (!UUID.test(id)) return null;
    const context = await this.db
      .prepare("SELECT project_id projectId FROM technical_contexts WHERE id=?")
      .bind(id)
      .first<{ projectId: string }>();
    if (!context) return null;
    const row = await this.db
      .prepare(
        `SELECT tc.id,tc.workspace_id workspaceId,tc.project_id projectId,tc.name,tc.description,tc.status,tc.created_by createdBy,tc.created_at createdAt,tc.updated_at updatedAt,tc.archived_at archivedAt,
 (SELECT COUNT(*) FROM technical_items ti WHERE ti.technical_context_id=tc.id AND ti.archived_at IS NULL AND ti.status IN ('open','in_progress')) openItems,a.projectStatus,a.projectVisibility,a.workspaceStatus,a.workspaceRole,a.owner,a.directRole,a.teamRole FROM technical_contexts tc JOIN (${accessSelect}) a ON true WHERE tc.id=?`,
      )
      .bind(userId, userId, userId, userId, context.projectId, id)
      .first<Row>();
    if (!row || !caps(row).includes("VIEW_TECHNICAL_CONTEXT") || row.archivedAt)
      return null;
    return contextView(row);
  }
  async archiveContext(id: string, userId: string, correlationId: string) {
    const context = await this.getContext(id, userId);
    if (!context || !context.capabilities.includes("ARCHIVE_TECHNICAL_ITEM"))
      return null;
    const open = await this.db
      .prepare(
        "SELECT COUNT(*) count FROM technical_items WHERE technical_context_id=? AND archived_at IS NULL AND status IN ('open','in_progress')",
      )
      .bind(id)
      .first<{ count: number }>();
    if (Number(open?.count) > 0)
      throw new ValidationError(
        "Close or cancel active items before archiving the context",
      );
    const now = new Date().toISOString();
    await this.db.batch([
      this.db
        .prepare(
          "UPDATE technical_contexts SET status='archived',archived_at=?,updated_at=? WHERE id=? AND archived_at IS NULL",
        )
        .bind(now, now, id),
      this.history(
        null,
        id,
        userId,
        "TechnicalContextArchived",
        "active",
        "archived",
        null,
        now,
      ),
      this.audit(
        userId,
        "technical_context.archived",
        "technical_context",
        id,
        correlationId,
        { projectId: context.projectId },
      ),
    ]);
    return { ...context, status: "archived", archivedAt: now, updatedAt: now };
  }
  async listItems(
    contextId: string,
    userId: string,
    query: {
      type?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      sort: string;
      direction: "asc" | "desc";
      limit: number;
      cursor?: string;
    },
  ) {
    const context = await this.getContext(contextId, userId);
    if (!context) throw new NotFoundError("Technical context");
    const where = ["ti.technical_context_id=?", "ti.archived_at IS NULL"],
      values: unknown[] = [
        userId,
        userId,
        userId,
        userId,
        context.projectId,
        contextId,
      ];
    for (const [key, column] of [
      ["type", "ti.type"],
      ["status", "ti.status"],
      ["priority", "ti.priority"],
      ["assigneeId", "ti.assignee_id"],
    ] as const)
      if (query[key]) {
        where.push(`${column}=?`);
        values.push(query[key]);
      }
    const offset = Math.max(0, Math.min(Number(query.cursor ?? 0) || 0, 10000));
    const order =
      query.sort === "created"
        ? "ti.created_at"
        : query.sort === "due"
          ? "COALESCE(ti.due_at,'9999-12-31')"
          : query.sort === "priority"
            ? priorityOrder
            : "ti.updated_at";
    values.push(query.limit + 1, offset);
    const rows = await this.db
      .prepare(
        `${this.itemSelect()} WHERE ${where.join(" AND ")} ORDER BY ${order} ${query.direction.toUpperCase()},ti.id ${query.direction.toUpperCase()} LIMIT ? OFFSET ?`,
      )
      .bind(...values)
      .all<Row>();
    return {
      items: rows.results.slice(0, query.limit).map(itemView),
      nextCursor:
        rows.results.length > query.limit ? String(offset + query.limit) : null,
    };
  }
  async createItem(
    contextId: string,
    userId: string,
    input: CreateTechnicalItem,
    correlationId: string,
  ) {
    const context = await this.getContext(contextId, userId);
    if (!context || !context.capabilities.includes("CREATE_TECHNICAL_ITEM"))
      return null;
    if (input.idempotencyKey) {
      const existing = await this.db
        .prepare(
          "SELECT id FROM technical_items WHERE technical_context_id=? AND created_by=? AND idempotency_key=?",
        )
        .bind(contextId, userId, input.idempotencyKey)
        .first<{ id: string }>();
      if (existing) return this.getItem(existing.id, userId);
    }
    if (
      input.assigneeId &&
      !context.capabilities.includes("ASSIGN_TECHNICAL_ITEM")
    )
      throw new ForbiddenError("Assignment capability is required");
    if (
      input.assigneeId &&
      !(await this.isProjectUser(context.projectId, input.assigneeId))
    )
      throw new ValidationError("Assignee must have active Project access");
    const reference = await this.reference(
      context.projectId,
      input.resourceType,
      input.resourceId,
    );
    if (!reference) throw new NotFoundError("Referenced resource");
    const id = crypto.randomUUID(),
      now = new Date().toISOString();
    const counter = await this.db
      .prepare(
        "UPDATE technical_context_counters SET next_number=next_number+1,updated_at=? WHERE technical_context_id=? RETURNING next_number-1 sequence",
      )
      .bind(now, contextId)
      .first<{ sequence: number }>();
    if (!counter)
      throw new AppError(
        "TECHNICAL_NUMBERING_ERROR",
        "Technical numbering is unavailable",
        409,
      );
    const sequence = Number(counter.sequence),
      number = `TEC-${String(sequence).padStart(3, "0")}`;
    const item = this.db
      .prepare(
        `INSERT INTO technical_items (id,technical_context_id,workspace_id,project_id,sequence,number,type,title,description,priority,status,assignee_id,resource_type,resource_id,resource_label,resource_version,due_at,idempotency_key,metadata_json,version,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,'open',?,?,?,?,?,?,?, '{}',1,?,?,?)`,
      )
      .bind(
        id,
        contextId,
        context.workspaceId,
        context.projectId,
        sequence,
        number,
        input.type,
        input.title,
        input.description,
        input.priority,
        input.assigneeId ?? null,
        input.resourceType,
        input.resourceId,
        reference.label,
        reference.version,
        input.dueAt ?? null,
        input.idempotencyKey ?? null,
        userId,
        now,
        now,
      );
    try {
      await this.db.batch([
      item,
      this.history(
        id,
        contextId,
        userId,
        "TechnicalItemCreated",
        null,
        "open",
        null,
        now,
      ),
      this.audit(
        userId,
        "technical_item.created",
        "technical_item",
        id,
        correlationId,
        {
          projectId: context.projectId,
          workspaceId: context.workspaceId,
          number,
          resourceType: input.resourceType,
          resourceId: input.resourceId,
        },
      ),
      this.event(
        "TechnicalItemCreated",
        id,
        userId,
        context.projectId,
        correlationId,
        { workspaceId: context.workspaceId, number },
      ),
      ]);
    } catch (error) {
      if (input.idempotencyKey) {
        const replay = await this.db
          .prepare(
            "SELECT id FROM technical_items WHERE technical_context_id=? AND created_by=? AND idempotency_key=?",
          )
          .bind(contextId, userId, input.idempotencyKey)
          .first<{ id: string }>();
        if (replay) return this.getItem(replay.id, userId);
      }
      throw error;
    }
    if (input.assigneeId)
      await this.recordAssignment(
        id,
        contextId,
        userId,
        input.assigneeId,
        context.projectId,
        correlationId,
        now,
      );
    return this.getItem(id, userId);
  }
  async getItem(id: string, userId: string) {
    if (!UUID.test(id)) return null;
    const base = await this.db
      .prepare(
        "SELECT project_id projectId FROM technical_items WHERE id=? AND archived_at IS NULL",
      )
      .bind(id)
      .first<{ projectId: string }>();
    if (!base) return null;
    const access = await this.access(base.projectId, userId);
    if (!access || !access.capabilities.includes("VIEW_TECHNICAL_CONTEXT"))
      return null;
    const row = await this.db
      .prepare(`${this.itemSelect()} WHERE ti.id=? AND ti.archived_at IS NULL`)
      .bind(userId, userId, userId, userId, base.projectId, id)
      .first<Row>();
    if (!row) return null;
    const item = itemView(row),
      history = (
        await this.db
          .prepare(
            "SELECT id,action,actor_user_id actorId,from_status fromStatus,to_status toStatus,reason,occurred_at occurredAt FROM technical_item_history WHERE technical_item_id=? ORDER BY occurred_at DESC,id DESC LIMIT 100",
          )
          .bind(id)
          .all<Row>()
      ).results;
    return { ...item, history };
  }
  async updateItem(
    id: string,
    userId: string,
    input: {
      title?: string;
      description?: string;
      priority?: TechnicalPriority;
      assigneeId?: string | null;
      dueAt?: string | null;
      expectedVersion?: number;
    },
    correlationId: string,
  ) {
    const current = await this.getItem(id, userId);
    if (!current || !current.capabilities.includes("EDIT_TECHNICAL_ITEM"))
      return null;
    if (
      input.assigneeId !== undefined &&
      !current.capabilities.includes("ASSIGN_TECHNICAL_ITEM")
    )
      throw new ForbiddenError("Assignment capability is required");
    if (
      input.assigneeId &&
      !(await this.isProjectUser(current.projectId, input.assigneeId))
    )
      throw new ValidationError("Assignee must have active Project access");
    const expected = input.expectedVersion ?? current.version,
      fields = ["updated_at=?", "version=version+1"],
      values: unknown[] = [new Date().toISOString()];
    for (const [key, column] of [
      ["title", "title"],
      ["description", "description"],
      ["priority", "priority"],
      ["assigneeId", "assignee_id"],
      ["dueAt", "due_at"],
    ] as const)
      if (input[key] !== undefined) {
        fields.push(`${column}=?`);
        values.push(input[key]);
      }
    values.push(id, expected);
    const result = await this.db
      .prepare(
        `UPDATE technical_items SET ${fields.join(",")} WHERE id=? AND version=? AND archived_at IS NULL AND status NOT IN ('cancelled')`,
      )
      .bind(...values)
      .run();
    if (!result.meta.changes)
      throw new AppError(
        "TECHNICAL_VERSION_CONFLICT",
        "Technical item changed after it was loaded",
        409,
        { currentVersion: (await this.getItem(id, userId))?.version },
      );
    const now = new Date().toISOString();
    await this.db.batch([
      this.history(
        id,
        current.technicalContextId,
        userId,
        "TechnicalItemUpdated",
        current.status,
        current.status,
        null,
        now,
      ),
      this.audit(
        userId,
        "technical_item.updated",
        "technical_item",
        id,
        correlationId,
        { fields: Object.keys(input), projectId: current.projectId },
      ),
    ]);
    if (
      input.assigneeId !== undefined &&
      input.assigneeId !== current.assigneeId &&
      input.assigneeId
    )
      await this.recordAssignment(
        id,
        current.technicalContextId,
        userId,
        input.assigneeId,
        current.projectId,
        correlationId,
        now,
      );
    return this.getItem(id, userId);
  }
  async transitionItem(
    id: string,
    userId: string,
    toStatus: TechnicalStatus,
    reason: string | null,
    expectedVersion: number | undefined,
    correlationId: string,
  ) {
    const current = await this.getItem(id, userId);
    if (!current || !current.capabilities.includes("CHANGE_TECHNICAL_STATUS"))
      return null;
    if (!canTransitionTechnicalItem(current.status, toStatus))
      throw new ValidationError(
        `Invalid technical transition: ${current.status} -> ${toStatus}`,
      );
    if (toStatus === "cancelled" && !reason)
      throw new ValidationError("Cancellation reason is required");
    const expected = expectedVersion ?? current.version,
      now = new Date().toISOString();
    const result = await this.db
      .prepare(
        "UPDATE technical_items SET status=?,updated_at=?,version=version+1 WHERE id=? AND version=? AND status=? AND archived_at IS NULL",
      )
      .bind(toStatus, now, id, expected, current.status)
      .run();
    if (!result.meta.changes)
      throw new AppError(
        "TECHNICAL_VERSION_CONFLICT",
        "Technical item changed after it was loaded",
        409,
      );
    const action =
      toStatus === "cancelled"
        ? "TechnicalItemCancelled"
        : "TechnicalItemStatusChanged";
    await this.db.batch([
      this.history(
        id,
        current.technicalContextId,
        userId,
        action,
        current.status,
        toStatus,
        reason,
        now,
      ),
      this.audit(
        userId,
        toStatus === "cancelled"
          ? "technical_item.cancelled"
          : "technical_item.status_changed",
        "technical_item",
        id,
        correlationId,
        {
          from: current.status,
          to: toStatus,
          reason,
          projectId: current.projectId,
        },
      ),
      this.event(action, id, userId, current.projectId, correlationId, {
        workspaceId: current.workspaceId,
        fromStatus: current.status,
        toStatus,
      }),
    ]);
    return this.getItem(id, userId);
  }
  async archiveItem(id: string, userId: string, correlationId: string) {
    const current = await this.getItem(id, userId);
    if (!current || !current.capabilities.includes("ARCHIVE_TECHNICAL_ITEM"))
      return null;
    if (!["closed", "cancelled"].includes(current.status))
      throw new ValidationError(
        "Only closed or cancelled items can be archived",
      );
    const now = new Date().toISOString();
    await this.db.batch([
      this.db
        .prepare(
          "UPDATE technical_items SET archived_at=?,updated_at=?,version=version+1 WHERE id=? AND archived_at IS NULL",
        )
        .bind(now, now, id),
      this.history(
        id,
        current.technicalContextId,
        userId,
        "TechnicalItemArchived",
        current.status,
        current.status,
        null,
        now,
      ),
      this.audit(
        userId,
        "technical_item.archived",
        "technical_item",
        id,
        correlationId,
        { projectId: current.projectId },
      ),
    ]);
    return {
      ...current,
      archivedAt: now,
      updatedAt: now,
      version: current.version + 1,
    };
  }
  private itemSelect() {
    return `SELECT ti.id,ti.technical_context_id technicalContextId,ti.workspace_id workspaceId,ti.project_id projectId,ti.sequence,ti.number,ti.type,ti.title,ti.description,ti.priority,ti.status,ti.assignee_id assigneeId,assignee.display_name assigneeName,ti.created_by createdBy,author.display_name createdByName,ti.due_at dueAt,ti.resource_type resourceType,ti.resource_id resourceId,ti.resource_label resourceLabel,ti.resource_version resourceVersion,ti.version,ti.created_at createdAt,ti.updated_at updatedAt,ti.archived_at archivedAt,a.projectStatus,a.projectVisibility,a.workspaceStatus,a.workspaceRole,a.owner,a.directRole,a.teamRole FROM technical_items ti JOIN user_profiles author ON author.id=ti.created_by LEFT JOIN user_profiles assignee ON assignee.id=ti.assignee_id JOIN (${accessSelect}) a ON true`;
  }
  private async isProjectUser(projectId: string, userId: string) {
    const access = await this.access(projectId, userId);
    return Boolean(access?.capabilities.includes("VIEW_TECHNICAL_CONTEXT"));
  }
  private async reference(projectId: string, type: string, id: string) {
    if (type === "project")
      return id === projectId ? { label: "Projeto", version: null } : null;
    if (type === "file")
      return this.db
        .prepare(
          "SELECT lf.display_name label,NULL version FROM logical_files lf JOIN file_links fl ON fl.file_id=lf.id AND fl.context_type='project' AND fl.context_id=? AND fl.deleted_at IS NULL WHERE lf.id=? AND lf.status='active'",
        )
        .bind(projectId, id)
        .first<{ label: string; version: null }>();
    if (type === "file_version")
      return this.db
        .prepare(
          "SELECT lf.display_name||' · V'||v.version_number label,v.version_number version FROM cloud_file_versions v JOIN logical_files lf ON lf.id=v.file_id JOIN file_links fl ON fl.file_id=lf.id AND fl.context_type='project' AND fl.context_id=? AND fl.deleted_at IS NULL WHERE v.id=? AND v.status='active' AND lf.status='active'",
        )
        .bind(projectId, id)
        .first<{ label: string; version: number }>();
    if (type === "folder")
      return this.db
        .prepare(
          "SELECT f.name label,NULL version FROM cloud_folders f JOIN cloud_spaces s ON s.id=f.cloud_space_id AND s.scope_type='project' AND s.scope_id=? WHERE f.id=? AND f.status='active'",
        )
        .bind(projectId, id)
        .first<{ label: string; version: null }>();
    return null;
  }
  private history(
    itemId: string | null,
    contextId: string,
    actorId: string,
    action: string,
    from: string | null,
    to: string | null,
    reason: string | null,
    now: string,
  ) {
    return this.db
      .prepare(
        "INSERT INTO technical_item_history (id,technical_item_id,technical_context_id,actor_user_id,action,from_status,to_status,reason,changes_json,occurred_at) VALUES (?,?,?,?,?,?,?,?, '{}',?)",
      )
      .bind(
        crypto.randomUUID(),
        itemId,
        contextId,
        actorId,
        action,
        from,
        to,
        reason,
        now,
      );
  }
  private audit(
    actorId: string,
    action: string,
    type: string,
    id: string,
    correlationId: string,
    context: Record<string, unknown>,
  ) {
    return this.db
      .prepare(
        "INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,?,?,'success',?,'connect-api',?,?)",
      )
      .bind(
        crypto.randomUUID(),
        actorId,
        action,
        type,
        id,
        correlationId,
        JSON.stringify(context),
        new Date().toISOString(),
      );
  }
  private event(
    type: string,
    id: string,
    actorId: string,
    projectId: string,
    correlationId: string,
    payload: Record<string, unknown>,
  ) {
    return this.db
      .prepare(
        "INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) VALUES (?,?,?,?,'project',?,?,?,'pending',?)",
      )
      .bind(
        crypto.randomUUID(),
        type,
        id,
        actorId,
        projectId,
        JSON.stringify(payload),
        correlationId,
        new Date().toISOString(),
      );
  }
  private async recordAssignment(
    itemId: string,
    contextId: string,
    actorId: string,
    targetId: string,
    projectId: string,
    correlationId: string,
    now: string,
  ) {
    await this.db.batch([
      this.history(
        itemId,
        contextId,
        actorId,
        "TechnicalItemAssigned",
        null,
        null,
        null,
        now,
      ),
      this.audit(
        actorId,
        "technical_item.assigned",
        "technical_item",
        itemId,
        correlationId,
        { targetId, projectId },
      ),
    ]);
  }
}
