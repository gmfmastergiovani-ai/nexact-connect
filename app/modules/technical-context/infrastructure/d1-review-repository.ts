import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/app/core/http/errors";
import type { TechnicalCapability } from "../domain/technical-context";
import { technicalCapabilities } from "../domain/technical-context-policy";
import {
  reviewTransition,
  type CreateReviewInput,
  type ReviewAction,
  type ReviewStatus,
} from "../domain/technical-review";
import type {
  ReviewListQuery,
  ReviewRepository,
  ReviewView,
} from "../application/review-ports";

type Row = Record<string, unknown>;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const accessSql = `SELECT p.status projectStatus,p.visibility projectVisibility,w.status workspaceStatus,wm.role workspaceRole,
 CASE WHEN p.owner_user_id=? THEN 1 ELSE 0 END owner,
 (SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) directRole,
 (SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active' LIMIT 1) teamRole
 FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE p.id=? AND w.status!='deleted'`;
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
function baseView(
  row: Row,
  capabilities: readonly TechnicalCapability[],
): ReviewView {
  return {
    id: String(row.id),
    technicalContextId: String(row.technicalContextId),
    technicalItemId: String(row.technicalItemId),
    workspaceId: String(row.workspaceId),
    projectId: String(row.projectId),
    sequence: Number(row.sequence),
    number: String(row.number),
    title: String(row.title),
    description: String(row.description),
    priority: row.priority as never,
    status: row.status as never,
    requestedBy: String(row.requestedBy),
    requestedByName: String(row.requestedByName),
    leadReviewerId: row.leadReviewerId ? String(row.leadReviewerId) : null,
    resourceType: row.resourceType as never,
    resourceId: String(row.resourceId),
    fileId: row.fileId ? String(row.fileId) : null,
    originalFileVersionId: row.originalFileVersionId
      ? String(row.originalFileVersionId)
      : null,
    originalVersionNumber:
      row.originalVersionNumber == null
        ? null
        : Number(row.originalVersionNumber),
    currentFileVersionId: row.currentFileVersionId
      ? String(row.currentFileVersionId)
      : null,
    currentVersionNumber:
      row.currentVersionNumber == null
        ? null
        : Number(row.currentVersionNumber),
    resourceRevisionId: row.resourceRevisionId
      ? String(row.resourceRevisionId)
      : null,
    resourceChecksum: row.resourceChecksum
      ? String(row.resourceChecksum)
      : null,
    resourceDisplayName: String(row.resourceDisplayName),
    currentCycle: Number(row.currentCycle),
    dueAt: row.dueAt ? String(row.dueAt) : null,
    overdue:
      Boolean(row.dueAt) &&
      Date.parse(String(row.dueAt)) < Date.now() &&
      !["completed", "cancelled"].includes(String(row.status)),
    version: Number(row.version),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    completedAt: row.completedAt ? String(row.completedAt) : null,
    cancelledAt: row.cancelledAt ? String(row.cancelledAt) : null,
    capabilities,
  };
}

export class D1ReviewRepository implements ReviewRepository {
  constructor(private readonly db: D1Database) {}
  private async access(projectId: string, userId: string) {
    const row = await this.db
      .prepare(accessSql)
      .bind(userId, userId, userId, userId, projectId)
      .first<Row>();
    return row ? { row, capabilities: caps(row) } : null;
  }
  private select() {
    return `SELECT r.id,r.technical_context_id technicalContextId,r.technical_item_id technicalItemId,r.workspace_id workspaceId,r.project_id projectId,r.sequence,r.number,r.title,r.description,r.priority,r.status,r.requested_by requestedBy,requester.display_name requestedByName,r.lead_reviewer_id leadReviewerId,r.resource_type resourceType,r.resource_id resourceId,r.file_id fileId,r.original_file_version_id originalFileVersionId,r.original_version_number originalVersionNumber,r.resource_revision_id resourceRevisionId,r.resource_checksum resourceChecksum,r.resource_display_name resourceDisplayName,r.current_cycle currentCycle,r.due_at dueAt,r.version,r.created_at createdAt,r.updated_at updatedAt,r.completed_at completedAt,r.cancelled_at cancelledAt,lf.current_version_id currentFileVersionId,lf.content_version_number currentVersionNumber FROM technical_reviews r JOIN user_profiles requester ON requester.id=r.requested_by LEFT JOIN logical_files lf ON lf.id=r.file_id`;
  }
  private async raw(id: string) {
    return this.db
      .prepare(`${this.select()} WHERE r.id=?`)
      .bind(id)
      .first<Row>();
  }
  private async projectUser(projectId: string, userId: string) {
    const access = await this.access(projectId, userId);
    return Boolean(access?.capabilities.includes("VIEW_REVIEW"));
  }
  private async reviewer(reviewId: string, userId: string) {
    return Boolean(
      await this.db
        .prepare(
          "SELECT 1 ok FROM technical_review_assignments WHERE review_id=? AND reviewer_id=? AND status='active'",
        )
        .bind(reviewId, userId)
        .first(),
    );
  }
  async list(contextId: string, userId: string, query: ReviewListQuery) {
    const context = await this.db
      .prepare(
        "SELECT project_id projectId FROM technical_contexts WHERE id=? AND archived_at IS NULL",
      )
      .bind(contextId)
      .first<{ projectId: string }>();
    if (!context) return { reviews: [], nextCursor: null };
    const access = await this.access(context.projectId, userId);
    if (!access?.capabilities.includes("VIEW_REVIEW"))
      return { reviews: [], nextCursor: null };
    const where = ["r.technical_context_id=?"],
      values: unknown[] = [contextId];
    if (query.status) {
      where.push("r.status=?");
      values.push(query.status);
    }
    if (query.reviewerId) {
      where.push(
        "EXISTS(SELECT 1 FROM technical_review_assignments ra WHERE ra.review_id=r.id AND ra.reviewer_id=? AND ra.status='active')",
      );
      values.push(query.reviewerId);
    }
    if (query.overdue) {
      where.push(
        "r.due_at<CURRENT_TIMESTAMP AND r.status NOT IN ('completed','cancelled')",
      );
    }
    const offset = query.cursor ? Number(query.cursor) : 0;
    values.push(query.limit + 1, offset);
    const rows = await this.db
      .prepare(
        `${this.select()} WHERE ${where.join(" AND ")} ORDER BY r.updated_at DESC,r.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...values)
      .all<Row>();
    return {
      reviews: rows.results
        .slice(0, query.limit)
        .map((row) => baseView(row, access.capabilities)),
      nextCursor:
        rows.results.length > query.limit ? String(offset + query.limit) : null,
    };
  }
  async get(id: string, userId: string) {
    if (!UUID.test(id)) return null;
    const row = await this.raw(id);
    if (!row) return null;
    const access = await this.access(String(row.projectId), userId);
    if (!access?.capabilities.includes("VIEW_REVIEW")) return null;
    const [assignments, cycles, history] = await Promise.all([
      this.db
        .prepare(
          `SELECT a.id,a.reviewer_id reviewerId,u.display_name reviewerName,a.role,a.status,a.assigned_at assignedAt,CASE WHEN EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=? AND pm.user_id=a.reviewer_id AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=a.reviewer_id AND wm.status='active' WHERE p.id=? AND (p.owner_user_id=a.reviewer_id OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public'))) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=a.reviewer_id AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=? AND pt.status='active') THEN 1 ELSE 0 END available FROM technical_review_assignments a JOIN user_profiles u ON u.id=a.reviewer_id WHERE a.review_id=? ORDER BY CASE a.role WHEN 'lead' THEN 0 ELSE 1 END,u.display_name`,
        )
        .bind(
          String(row.projectId),
          String(row.projectId),
          String(row.projectId),
          id,
        )
        .all<Row>(),
      this.db
        .prepare(
          `SELECT c.id,c.sequence,c.status,c.started_by startedBy,u.display_name startedByName,c.started_at startedAt,c.completed_at completedAt,c.summary,c.presented_file_version_id presentedFileVersionId,pv.version_number presentedVersionNumber,c.version,c.created_at createdAt,c.updated_at updatedAt FROM technical_review_cycles c LEFT JOIN user_profiles u ON u.id=c.started_by LEFT JOIN cloud_file_versions pv ON pv.id=c.presented_file_version_id WHERE c.review_id=? ORDER BY c.sequence`,
        )
        .bind(id)
        .all<Row>(),
      this.db
        .prepare(
          "SELECT h.id,h.action,h.actor_user_id actorId,u.display_name actorName,h.from_status fromStatus,h.to_status toStatus,h.reason,h.changes_json changesJson,h.occurred_at occurredAt FROM technical_item_history h JOIN user_profiles u ON u.id=h.actor_user_id WHERE h.technical_item_id=? ORDER BY h.occurred_at,h.id",
        )
        .bind(String(row.technicalItemId))
        .all<Row>(),
    ]);
    const view = baseView(row, access.capabilities);
    view.assignments = assignments.results.map((a) => ({
      id: String(a.id),
      reviewerId: String(a.reviewerId),
      reviewerName: String(a.reviewerName),
      role: a.role as "lead" | "reviewer",
      status: String(a.status),
      assignedAt: String(a.assignedAt),
      available: Boolean(a.available),
    }));
    view.cycles = cycles.results.map((c) => ({
      id: String(c.id),
      sequence: Number(c.sequence),
      status: c.status as never,
      startedBy: c.startedBy ? String(c.startedBy) : null,
      startedByName: c.startedByName ? String(c.startedByName) : null,
      startedAt: c.startedAt ? String(c.startedAt) : null,
      completedAt: c.completedAt ? String(c.completedAt) : null,
      summary: String(c.summary),
      presentedFileVersionId: c.presentedFileVersionId
        ? String(c.presentedFileVersionId)
        : null,
      presentedVersionNumber:
        c.presentedVersionNumber == null
          ? null
          : Number(c.presentedVersionNumber),
      version: Number(c.version),
      createdAt: String(c.createdAt),
      updatedAt: String(c.updatedAt),
    }));
    view.history = history.results;
    return view;
  }
  private async snapshot(projectId: string, input: CreateReviewInput) {
    if (
      input.resourceType === "file" ||
      input.resourceType === "file_version"
    ) {
      if (!input.fileVersionId)
        throw new ValidationError("A concrete file version is required");
      const row = await this.db
        .prepare(
          `SELECT v.id fileVersionId,v.file_id fileId,v.version_number versionNumber,v.revision_id revisionId,v.checksum_sha256 checksum,lf.display_name displayName FROM cloud_file_versions v JOIN logical_files lf ON lf.id=v.file_id AND lf.status='active' JOIN cloud_spaces cs ON cs.id=lf.cloud_space_id AND cs.scope_type='project' AND cs.scope_id=? AND cs.status='active' WHERE v.id=? AND v.status='active' AND (?='file_version' OR lf.id=?)`,
        )
        .bind(
          projectId,
          input.fileVersionId,
          input.resourceType,
          input.resourceId,
        )
        .first<Row>();
      if (!row) throw new NotFoundError("Reviewed file version");
      return {
        resourceType: "file_version" as const,
        resourceId: String(row.fileVersionId),
        fileId: String(row.fileId),
        fileVersionId: String(row.fileVersionId),
        versionNumber: Number(row.versionNumber),
        revisionId: String(row.revisionId),
        checksum: String(row.checksum),
        displayName: String(row.displayName),
      };
    }
    if (input.resourceType === "project") {
      const row = await this.db
        .prepare("SELECT id,name displayName FROM projects WHERE id=? AND id=?")
        .bind(input.resourceId, projectId)
        .first<Row>();
      if (!row) throw new NotFoundError("Reviewed Project");
      return {
        resourceType: "project" as const,
        resourceId: projectId,
        fileId: null,
        fileVersionId: null,
        versionNumber: null,
        revisionId: null,
        checksum: null,
        displayName: String(row.displayName),
      };
    }
    throw new ValidationError(
      "Reviews currently require a Project or versioned file resource",
    );
  }
  async create(
    contextId: string,
    userId: string,
    input: CreateReviewInput,
    correlationId: string,
  ) {
    const context = await this.db
      .prepare(
        "SELECT id,workspace_id workspaceId,project_id projectId FROM technical_contexts WHERE id=? AND archived_at IS NULL",
      )
      .bind(contextId)
      .first<{ id: string; workspaceId: string; projectId: string }>();
    if (!context) return null;
    const access = await this.access(context.projectId, userId);
    if (!access?.capabilities.includes("CREATE_REVIEW")) return null;
    const requestFingerprint = JSON.stringify({
      title: input.title,
      description: input.description,
      priority: input.priority,
      dueAt: input.dueAt,
      reviewerIds: [...input.reviewerIds].sort(),
      leadReviewerId: input.leadReviewerId,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      fileVersionId: input.fileVersionId,
    });
    {
      const prior = await this.db
        .prepare(
          "SELECT id,request_fingerprint fingerprint FROM technical_reviews WHERE technical_context_id=? AND requested_by=? AND idempotency_key=?",
        )
        .bind(contextId, userId, input.idempotencyKey)
        .first<{ id: string; fingerprint: string }>();
      if (prior) {
        if (prior.fingerprint !== requestFingerprint)
          throw new AppError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key was used for another review",
            409,
          );
        return this.get(prior.id, userId);
      }
    }
    if (
      input.reviewerIds.length &&
      !access.capabilities.includes("MANAGE_REVIEWERS")
    )
      throw new ForbiddenError("Reviewer management capability is required");
    for (const reviewerId of input.reviewerIds)
      if (
        !UUID.test(reviewerId) ||
        !(await this.projectUser(context.projectId, reviewerId))
      )
        throw new ValidationError("Reviewer must have active Project access");
    const snapshot = await this.snapshot(context.projectId, input),
      now = new Date().toISOString();
    await this.db
      .prepare(
        "INSERT INTO technical_review_counters (technical_context_id,next_number,updated_at) VALUES (?,1,?) ON CONFLICT(technical_context_id) DO NOTHING",
      )
      .bind(contextId, now)
      .run();
    const [reviewCounter, itemCounter] = await Promise.all([
      this.db
        .prepare(
          "UPDATE technical_review_counters SET next_number=next_number+1,updated_at=? WHERE technical_context_id=? RETURNING next_number-1 sequence",
        )
        .bind(now, contextId)
        .first<{ sequence: number }>(),
      this.db
        .prepare(
          "UPDATE technical_context_counters SET next_number=next_number+1,updated_at=? WHERE technical_context_id=? RETURNING next_number-1 sequence",
        )
        .bind(now, contextId)
        .first<{ sequence: number }>(),
    ]);
    if (!reviewCounter || !itemCounter)
      throw new AppError(
        "TECHNICAL_NUMBERING_ERROR",
        "Review numbering is unavailable",
        409,
      );
    const id = crypto.randomUUID(),
      itemId = crypto.randomUUID(),
      sequence = Number(reviewCounter.sequence),
      number = `REV-${String(sequence).padStart(3, "0")}`,
      itemSequence = Number(itemCounter.sequence),
      itemNumber = `TEC-${String(itemSequence).padStart(3, "0")}`;
    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          `INSERT INTO technical_items (id,technical_context_id,workspace_id,project_id,sequence,number,type,title,description,priority,status,assignee_id,resource_type,resource_id,resource_label,resource_version,due_at,idempotency_key,metadata_json,version,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,'review',?,?,?,'open',?,?,?,?,?,?,NULL,?,1,?,?,?)`,
        )
        .bind(
          itemId,
          contextId,
          context.workspaceId,
          context.projectId,
          itemSequence,
          itemNumber,
          input.title,
          input.description,
          input.priority,
          input.leadReviewerId,
          snapshot.resourceType,
          snapshot.resourceId,
          `${snapshot.displayName}${snapshot.versionNumber ? ` · V${snapshot.versionNumber}` : ""}`,
          snapshot.versionNumber,
          input.dueAt,
          JSON.stringify({ reviewId: id }),
          userId,
          now,
          now,
        ),
      this.db
        .prepare(
          `INSERT INTO technical_reviews (id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,description,priority,status,requested_by,lead_reviewer_id,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_revision_id,resource_checksum,resource_display_name,current_cycle,due_at,idempotency_key,request_fingerprint,metadata_json,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,0,?,?,?,'{}',1,?,?)`,
        )
        .bind(
          id,
          contextId,
          itemId,
          context.workspaceId,
          context.projectId,
          sequence,
          number,
          input.title,
          input.description,
          input.priority,
          userId,
          input.leadReviewerId,
          snapshot.resourceType,
          snapshot.resourceId,
          snapshot.fileId,
          snapshot.fileVersionId,
          snapshot.versionNumber,
          snapshot.revisionId,
          snapshot.checksum,
          snapshot.displayName,
          input.dueAt,
          input.idempotencyKey,
          requestFingerprint,
          now,
          now,
        ),
      this.db
        .prepare("UPDATE technical_items SET review_id=? WHERE id=?")
        .bind(id, itemId),
    ];
    for (const reviewerId of input.reviewerIds)
      statements.push(
        this.db
          .prepare(
            "INSERT INTO technical_review_assignments (id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES (?,?,?,?,?,'active',?,?)",
          )
          .bind(
            crypto.randomUUID(),
            id,
            reviewerId,
            reviewerId === input.leadReviewerId ? "lead" : "reviewer",
            userId,
            now,
            now,
          ),
      );
    statements.push(
      this.history(
        itemId,
        contextId,
        userId,
        "TechnicalReviewCreated",
        null,
        "draft",
        null,
        { reviewId: id, number, resource: snapshot },
        now,
      ),
      this.audit(
        userId,
        "technical_review.created",
        "technical_review",
        id,
        correlationId,
        {
          workspaceId: context.workspaceId,
          projectId: context.projectId,
          number,
          originalFileVersionId: snapshot.fileVersionId,
        },
        now,
      ),
    );
    try {
      await this.db.batch(statements);
    } catch (error) {
      const replay = await this.db
        .prepare(
          "SELECT id,request_fingerprint fingerprint FROM technical_reviews WHERE technical_context_id=? AND requested_by=? AND idempotency_key=?",
        )
        .bind(contextId, userId, input.idempotencyKey)
        .first<{ id: string; fingerprint: string }>();
      if (replay) {
        if (replay.fingerprint !== requestFingerprint)
          throw new AppError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key was used for another review",
            409,
          );
        return this.get(replay.id, userId);
      }
      throw error;
    }
    return this.get(id, userId);
  }
  async transition(
    id: string,
    userId: string,
    input: {
      action: ReviewAction;
      reason: string | null;
      summary: string;
      expectedVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ) {
    const current = await this.get(id, userId);
    if (!current) return null;
    const fingerprint = JSON.stringify({
      action: input.action,
      reason: input.reason,
      summary: input.summary,
      expectedVersion: input.expectedVersion,
    });
    const replay = await this.db
      .prepare(
        "SELECT request_fingerprint fingerprint FROM technical_review_operations WHERE review_id=? AND actor_user_id=? AND operation=? AND idempotency_key=?",
      )
      .bind(id, userId, input.action, input.idempotencyKey)
      .first<{ fingerprint: string }>();
    if (replay) {
      if (replay.fingerprint !== fingerprint)
        throw new AppError(
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key was used for another transition",
          409,
        );
      return this.get(id, userId);
    }
    if (current.version !== input.expectedVersion)
      throw new AppError(
        "REVIEW_VERSION_CONFLICT",
        "Technical review changed",
        409,
        { currentVersion: current.version },
      );
    const assigned = await this.reviewer(id, userId),
      requestedBy = current.requestedBy === userId,
      manager = current.capabilities.includes("MANAGE_REVIEWERS");
    if (
      input.action === "request" &&
      !current.capabilities.includes("REQUEST_REVIEW")
    )
      throw new ForbiddenError();
    if (input.action === "request") {
      const activeReviewers = await this.db
        .prepare(
          "SELECT COUNT(*) count FROM technical_review_assignments WHERE review_id=? AND status='active'",
        )
        .bind(id)
        .first<{ count: number }>();
      if (!activeReviewers?.count)
        throw new ValidationError(
          "At least one active reviewer is required before requesting review",
        );
    }
    const reviewerCapability = {
      start: "START_REVIEW",
      request_changes: "REQUEST_CHANGES",
      complete: "COMPLETE_REVIEW",
    } as const;
    if (input.action in reviewerCapability) {
      const capability =
        reviewerCapability[input.action as keyof typeof reviewerCapability];
      if (!assigned || !current.capabilities.includes(capability))
        throw new ForbiddenError(
          "An active reviewer assignment and capability are required",
        );
    }
    if (
      input.action === "respond" &&
      !requestedBy &&
      !current.capabilities.includes("RESPOND_REVIEW")
    )
      throw new ForbiddenError();
    if (
      input.action === "reopen" &&
      !current.capabilities.includes("REOPEN_REVIEW")
    )
      throw new ForbiddenError();
    if (input.action === "cancel" && !manager && !requestedBy)
      throw new ForbiddenError();
    if (
      ["request_changes", "reopen", "cancel"].includes(input.action) &&
      !input.reason
    )
      throw new ValidationError("A reason is required");
    const next = reviewTransition(current.status as ReviewStatus, input.action);
    if (!next)
      throw new AppError(
        "REVIEW_TRANSITION_INVALID",
        "Review transition is not allowed",
        409,
        { status: current.status, action: input.action },
      );
    const now = new Date().toISOString(),
      nextVersion = current.version + 1,
      newCycle =
        input.action === "request"
          ? 1
          : ["respond", "reopen"].includes(input.action)
            ? current.currentCycle + 1
            : current.currentCycle,
      cycleId = crypto.randomUUID(),
      technicalStatus = {
        draft: "open",
        requested: "open",
        in_review: "in_progress",
        changes_requested: "answered",
        responded: "answered",
        completed: "closed",
        reopened: "reopened",
        cancelled: "cancelled",
      }[next],
      eventId = `TechnicalReview:${input.action}:${id}:${nextVersion}`;
    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          `UPDATE technical_reviews SET status=?,current_cycle=?,version=version+1,updated_at=?,completed_at=CASE WHEN ?='completed' THEN ? ELSE completed_at END,cancelled_at=CASE WHEN ?='cancelled' THEN ? ELSE cancelled_at END WHERE id=? AND version=? AND status=?`,
        )
        .bind(
          next,
          newCycle,
          now,
          next,
          now,
          next,
          now,
          id,
          current.version,
          current.status,
        ),
    ];
    const exists =
      "EXISTS(SELECT 1 FROM technical_reviews WHERE id=? AND version=? AND updated_at=?)";
    if (
      input.action === "request" ||
      input.action === "reopen" ||
      input.action === "respond"
    )
      statements.push(
        this.db
          .prepare(
            `INSERT INTO technical_review_cycles (id,review_id,sequence,status,summary,version,metadata_json,created_at,updated_at) SELECT ?,?,?, 'open',?,1,'{}',?,? WHERE ${exists}`,
          )
          .bind(
            cycleId,
            id,
            newCycle,
            input.summary,
            now,
            now,
            id,
            nextVersion,
            now,
          ),
      );
    if (input.action === "start")
      statements.push(
        this.db
          .prepare(
            `UPDATE technical_review_cycles SET status='in_review',started_by=?,started_at=COALESCE(started_at,?),version=version+1,updated_at=? WHERE review_id=? AND sequence=? AND version>=1 AND ${exists}`,
          )
          .bind(
            userId,
            now,
            now,
            id,
            current.currentCycle,
            id,
            nextVersion,
            now,
          ),
      );
    if (input.action === "request_changes")
      statements.push(
        this.db
          .prepare(
            `UPDATE technical_review_cycles SET status='waiting_response',summary=?,version=version+1,updated_at=? WHERE review_id=? AND sequence=? AND status='in_review' AND ${exists}`,
          )
          .bind(
            input.summary,
            now,
            id,
            current.currentCycle,
            id,
            nextVersion,
            now,
          ),
      );
    if (input.action === "respond")
      statements.push(
        this.db
          .prepare(
            `UPDATE technical_review_cycles SET status='completed',completed_at=?,version=version+1,updated_at=? WHERE review_id=? AND sequence=? AND status='waiting_response' AND ${exists}`,
          )
          .bind(now, now, id, current.currentCycle, id, nextVersion, now),
      );
    if (input.action === "complete")
      statements.push(
        this.db
          .prepare(
            `UPDATE technical_review_cycles SET status='completed',summary=?,completed_at=?,version=version+1,updated_at=? WHERE review_id=? AND sequence=? AND status='in_review' AND ${exists}`,
          )
          .bind(
            input.summary,
            now,
            now,
            id,
            current.currentCycle,
            id,
            nextVersion,
            now,
          ),
      );
    statements.push(
      this.db
        .prepare(
          `UPDATE technical_items SET status=?,review_cycle_id=CASE WHEN ?=1 THEN ? ELSE review_cycle_id END,version=version+1,updated_at=? WHERE id=? AND ${exists}`,
        )
        .bind(
          technicalStatus,
          ["request", "respond", "reopen"].includes(input.action) ? 1 : 0,
          cycleId,
          now,
          current.technicalItemId,
          id,
          nextVersion,
          now,
        ),
      this.db
        .prepare(
          `INSERT INTO technical_review_operations (id,review_id,actor_user_id,operation,idempotency_key,request_fingerprint,result_version,created_at) SELECT ?,?,?,?,?,?,?,? WHERE ${exists}`,
        )
        .bind(
          crypto.randomUUID(),
          id,
          userId,
          input.action,
          input.idempotencyKey,
          fingerprint,
          nextVersion,
          now,
          id,
          nextVersion,
          now,
        ),
      this.db
        .prepare(
          `INSERT INTO technical_item_history (id,technical_item_id,technical_context_id,actor_user_id,action,from_status,to_status,reason,changes_json,occurred_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE ${exists}`,
        )
        .bind(
          crypto.randomUUID(),
          current.technicalItemId,
          current.technicalContextId,
          userId,
          `TechnicalReview${input.action
            .split("_")
            .map((x) => x[0].toUpperCase() + x.slice(1))
            .join("")}`,
          current.status,
          next,
          input.reason,
          JSON.stringify({
            reviewId: id,
            cycle: newCycle,
            summary: input.summary,
          }),
          now,
          id,
          nextVersion,
          now,
        ),
      this.db
        .prepare(
          `INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) SELECT ?,?,?, 'technical_review',?,'success',?,'connect-api',?,? WHERE ${exists}`,
        )
        .bind(
          crypto.randomUUID(),
          userId,
          `technical_review.${input.action}`,
          id,
          correlationId,
          JSON.stringify({
            workspaceId: current.workspaceId,
            projectId: current.projectId,
            cycle: newCycle,
            from: current.status,
            to: next,
          }),
          now,
          id,
          nextVersion,
          now,
        ),
      this.db
        .prepare(
          `INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) SELECT ?,?,?,?,?,?,?,?,'pending',? WHERE ${exists}`,
        )
        .bind(
          eventId,
          {
            request: "ReviewRequested",
            start: "ReviewCycleStarted",
            request_changes: "ReviewChangesRequested",
            respond: "ReviewResponded",
            complete: "ReviewCompleted",
            reopen: "ReviewReopened",
            cancel: "ReviewCancelled",
          }[input.action],
          id,
          userId,
          "project",
          current.projectId,
          JSON.stringify({
            targetUserId:
              input.action === "request"
                ? current.leadReviewerId
                : current.requestedBy,
            metadata: { number: current.number, cycle: newCycle, status: next },
          }),
          correlationId,
          now,
          id,
          nextVersion,
          now,
        ),
    );
    const results = await this.db.batch(statements);
    if (Number(results[0]?.meta.changes ?? 0) !== 1)
      throw new AppError(
        "REVIEW_VERSION_CONFLICT",
        "Technical review changed",
        409,
        { currentVersion: (await this.raw(id))?.version },
      );
    return this.get(id, userId);
  }
  async assign(
    id: string,
    userId: string,
    input: {
      reviewerIds: string[];
      leadReviewerId: string | null;
      expectedVersion: number;
    },
    correlationId: string,
  ) {
    const current = await this.get(id, userId);
    if (!current) return null;
    if (!current.capabilities.includes("MANAGE_REVIEWERS"))
      throw new ForbiddenError();
    if (current.version !== input.expectedVersion)
      throw new AppError(
        "REVIEW_VERSION_CONFLICT",
        "Technical review changed",
        409,
        { currentVersion: current.version },
      );
    if (
      input.leadReviewerId &&
      !input.reviewerIds.includes(input.leadReviewerId)
    )
      throw new ValidationError("Lead reviewer must be assigned");
    for (const reviewerId of input.reviewerIds)
      if (
        !UUID.test(reviewerId) ||
        !(await this.projectUser(current.projectId, reviewerId))
      )
        throw new ValidationError("Reviewer must have active Project access");
    const now = new Date().toISOString(),
      nextVersion = current.version + 1,
      statements: D1PreparedStatement[] = [
        this.db
          .prepare(
            "UPDATE technical_reviews SET lead_reviewer_id=?,version=version+1,updated_at=? WHERE id=? AND version=?",
          )
          .bind(input.leadReviewerId, now, id, current.version),
        this.db
          .prepare(
            "UPDATE technical_review_assignments SET status='revoked',updated_at=? WHERE review_id=?",
          )
          .bind(now, id),
      ];
    for (const reviewerId of input.reviewerIds)
      statements.push(
        this.db
          .prepare(
            "INSERT INTO technical_review_assignments (id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES (?,?,?,?,?,'active',?,?) ON CONFLICT(review_id,reviewer_id) DO UPDATE SET role=excluded.role,assigned_by=excluded.assigned_by,status='active',updated_at=excluded.updated_at",
          )
          .bind(
            crypto.randomUUID(),
            id,
            reviewerId,
            reviewerId === input.leadReviewerId ? "lead" : "reviewer",
            userId,
            now,
            now,
          ),
      );
    statements.push(
      this.history(
        current.technicalItemId,
        current.technicalContextId,
        userId,
        "TechnicalReviewReviewersChanged",
        current.status,
        current.status,
        null,
        {
          reviewId: id,
          reviewerIds: input.reviewerIds,
          leadReviewerId: input.leadReviewerId,
          version: nextVersion,
        },
        now,
      ),
      this.audit(
        userId,
        "technical_review.reviewers_changed",
        "technical_review",
        id,
        correlationId,
        { projectId: current.projectId, reviewerIds: input.reviewerIds },
        now,
      ),
    );
    const result = await this.db.batch(statements);
    if (Number(result[0]?.meta.changes ?? 0) !== 1)
      throw new AppError(
        "REVIEW_VERSION_CONFLICT",
        "Technical review changed",
        409,
      );
    return this.get(id, userId);
  }
  async summary(projectId: string, userId: string) {
    const access = await this.access(projectId, userId);
    if (!access?.capabilities.includes("VIEW_REVIEW"))
      throw new NotFoundError("Project");
    const row = await this.db
      .prepare(
        `SELECT SUM(CASE WHEN r.status IN ('requested','in_review','responded','reopened') AND EXISTS(SELECT 1 FROM technical_review_assignments a WHERE a.review_id=r.id AND a.reviewer_id=? AND a.status='active') THEN 1 ELSE 0 END) awaitingMyReview,SUM(CASE WHEN r.status='changes_requested' THEN 1 ELSE 0 END) changesRequested,SUM(CASE WHEN r.due_at<CURRENT_TIMESTAMP AND r.status NOT IN ('completed','cancelled') THEN 1 ELSE 0 END) overdue FROM technical_reviews r WHERE r.project_id=?`,
      )
      .bind(userId, projectId)
      .first<Row>();
    return {
      awaitingMyReview: Number(row?.awaitingMyReview ?? 0),
      changesRequested: Number(row?.changesRequested ?? 0),
      overdue: Number(row?.overdue ?? 0),
    };
  }
  private history(
    itemId: string,
    contextId: string,
    actor: string,
    action: string,
    from: string | null,
    to: string | null,
    reason: string | null,
    changes: unknown,
    now: string,
  ) {
    return this.db
      .prepare(
        "INSERT INTO technical_item_history (id,technical_item_id,technical_context_id,actor_user_id,action,from_status,to_status,reason,changes_json,occurred_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      )
      .bind(
        crypto.randomUUID(),
        itemId,
        contextId,
        actor,
        action,
        from,
        to,
        reason,
        JSON.stringify(changes),
        now,
      );
  }
  private audit(
    actor: string,
    action: string,
    type: string,
    id: string,
    correlationId: string,
    context: unknown,
    now: string,
  ) {
    return this.db
      .prepare(
        "INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,?,?,'success',?,'connect-api',?,?)",
      )
      .bind(
        crypto.randomUUID(),
        actor,
        action,
        type,
        id,
        correlationId,
        JSON.stringify(context),
        now,
      );
  }
}
