import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/app/core/http/errors";
import type {
  DecisionRepository,
  DecisionView,
} from "../application/decision-ports";
import type { TechnicalCapability } from "../domain/technical-context";
import { technicalCapabilities } from "../domain/technical-context-policy";
import type { DecisionType } from "../domain/technical-decision";

type Row = Record<string, unknown>;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const accessSql = `SELECT p.status projectStatus,p.visibility projectVisibility,w.status workspaceStatus,wm.role workspaceRole,CASE WHEN p.owner_user_id=? THEN 1 ELSE 0 END owner,(SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) directRole,(SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active' LIMIT 1) teamRole FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE p.id=? AND w.status!='deleted'`;
function capabilities(row: Row): readonly TechnicalCapability[] {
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
function view(row: Row, caps: readonly TechnicalCapability[]): DecisionView {
  let metadata: Record<string, unknown> = {};
  try {
    metadata = JSON.parse(String(row.metadataJson ?? "{}"));
  } catch {}
  return {
    id: String(row.id),
    technicalContextId: String(row.technicalContextId),
    reviewId: String(row.reviewId),
    reviewCycleId: row.reviewCycleId ? String(row.reviewCycleId) : null,
    workspaceId: String(row.workspaceId),
    projectId: String(row.projectId),
    sequence: Number(row.sequence),
    number: String(row.number),
    decisionType: row.decisionType as DecisionType,
    decidedBy: String(row.decidedBy),
    decidedByName: String(row.decidedByName),
    decidedAt: String(row.decidedAt),
    rationale: String(row.rationale),
    status: row.status as never,
    supersedesDecisionId: row.supersedesDecisionId
      ? String(row.supersedesDecisionId)
      : null,
    supersededByDecisionId: row.supersededByDecisionId
      ? String(row.supersededByDecisionId)
      : null,
    resourceType: String(row.resourceType),
    resourceId: String(row.resourceId),
    fileId: row.fileId ? String(row.fileId) : null,
    fileVersionId: row.fileVersionId ? String(row.fileVersionId) : null,
    versionNumber: row.versionNumber == null ? null : Number(row.versionNumber),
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
    selfApproval: metadata.selfApproval === true,
    version: Number(row.version),
    capabilities: caps,
  };
}

export class D1DecisionRepository implements DecisionRepository {
  constructor(private readonly db: D1Database) {}
  private select() {
    return `SELECT d.id,d.technical_context_id technicalContextId,d.review_id reviewId,d.review_cycle_id reviewCycleId,d.workspace_id workspaceId,d.project_id projectId,d.sequence,d.number,d.decision_type decisionType,d.decided_by decidedBy,u.display_name decidedByName,d.decided_at decidedAt,d.rationale,d.status,d.supersedes_decision_id supersedesDecisionId,(SELECT n.id FROM technical_decisions n WHERE n.supersedes_decision_id=d.id LIMIT 1) supersededByDecisionId,d.resource_type resourceType,d.resource_id resourceId,d.file_id fileId,d.file_version_id fileVersionId,d.version_number versionNumber,d.resource_revision_id resourceRevisionId,d.resource_checksum resourceChecksum,d.resource_display_name resourceDisplayName,d.metadata_json metadataJson,d.version,lf.current_version_id currentFileVersionId,lf.content_version_number currentVersionNumber FROM technical_decisions d JOIN user_profiles u ON u.id=d.decided_by LEFT JOIN logical_files lf ON lf.id=d.file_id`;
  }
  private async access(projectId: string, userId: string) {
    const row = await this.db
      .prepare(accessSql)
      .bind(userId, userId, userId, userId, projectId)
      .first<Row>();
    return row ? capabilities(row) : null;
  }
  private async raw(id: string) {
    return this.db
      .prepare(`${this.select()} WHERE d.id=?`)
      .bind(id)
      .first<Row>();
  }
  async list(reviewId: string, userId: string) {
    if (!UUID.test(reviewId)) return [];
    const review = await this.db
      .prepare("SELECT project_id projectId FROM technical_reviews WHERE id=?")
      .bind(reviewId)
      .first<{ projectId: string }>();
    if (!review) return [];
    const caps = await this.access(review.projectId, userId);
    if (!caps?.includes("VIEW_TECHNICAL_DECISION")) return [];
    const rows = await this.db
      .prepare(`${this.select()} WHERE d.review_id=? ORDER BY d.sequence DESC`)
      .bind(reviewId)
      .all<Row>();
    return rows.results.map((row) => view(row, caps));
  }
  async get(id: string, userId: string) {
    if (!UUID.test(id)) return null;
    const row = await this.raw(id);
    if (!row) return null;
    const caps = await this.access(String(row.projectId), userId);
    return caps?.includes("VIEW_TECHNICAL_DECISION") ? view(row, caps) : null;
  }
  private required(type: DecisionType) {
    return type === "approved"
      ? ("APPROVE_TECHNICAL_ITEM" as const)
      : type === "approved_with_comments"
        ? ("APPROVE_WITH_COMMENTS" as const)
        : ("REJECT_TECHNICAL_ITEM" as const);
  }
  private async blocking(review: Row) {
    const row = await this.db
      .prepare(
        "SELECT COUNT(*) count FROM technical_items WHERE technical_context_id=? AND project_id=? AND is_blocking=1 AND archived_at IS NULL AND status NOT IN ('resolved','closed','cancelled')",
      )
      .bind(review.technicalContextId, review.projectId)
      .first<{ count: number }>();
    return Number(row?.count ?? 0);
  }
  private async prior(
    reviewId: string,
    actor: string,
    key: string,
    fingerprint: string,
  ) {
    const row = await this.db
      .prepare(
        "SELECT id,request_fingerprint fingerprint FROM technical_decisions WHERE review_id=? AND decided_by=? AND idempotency_key=?",
      )
      .bind(reviewId, actor, key)
      .first<{ id: string; fingerprint: string }>();
    if (!row) return null;
    if (row.fingerprint !== fingerprint)
      throw new AppError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency key was used for another decision",
        409,
      );
    return row.id;
  }
  private async review(id: string) {
    return this.db
      .prepare(
        `SELECT r.id,r.technical_context_id technicalContextId,r.technical_item_id technicalItemId,r.workspace_id workspaceId,r.project_id projectId,r.status,r.requested_by requestedBy,r.resource_type resourceType,r.resource_id resourceId,r.file_id fileId,r.original_file_version_id fileVersionId,r.original_version_number versionNumber,r.resource_revision_id revisionId,r.resource_checksum checksum,r.resource_display_name displayName,r.current_cycle currentCycle,r.current_decision_id currentDecisionId,r.version,(SELECT id FROM technical_review_cycles WHERE review_id=r.id AND sequence=r.current_cycle) reviewCycleId FROM technical_reviews r WHERE r.id=?`,
      )
      .bind(id)
      .first<Row>();
  }
  async create(
    reviewId: string,
    userId: string,
    input: {
      decisionType: DecisionType;
      rationale: string;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ) {
    return this.issue(reviewId, userId, input, correlationId, null, null);
  }
  async supersede(
    decisionId: string,
    userId: string,
    input: {
      decisionType: DecisionType;
      rationale: string;
      expectedDecisionVersion: number;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ) {
    const previous = await this.raw(decisionId);
    if (!previous) return null;
    if (
      String(previous.status) !== "current" ||
      Number(previous.version) !== input.expectedDecisionVersion
    )
      throw new AppError(
        "DECISION_VERSION_CONFLICT",
        "Technical decision changed",
        409,
      );
    return this.issue(
      String(previous.reviewId),
      userId,
      input,
      correlationId,
      decisionId,
      input.expectedDecisionVersion,
    );
  }
  private async issue(
    reviewId: string,
    userId: string,
    input: {
      decisionType: DecisionType;
      rationale: string;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
    supersedesId: string | null,
    supersedesVersion: number | null,
  ) {
    const review = await this.review(reviewId);
    if (!review) return null;
    const caps = await this.access(String(review.projectId), userId);
    if (
      !caps?.includes("CREATE_TECHNICAL_DECISION") ||
      !caps.includes(this.required(input.decisionType))
    )
      throw new ForbiddenError("Approver capability is required");
    const fingerprint = JSON.stringify({
      decisionType: input.decisionType,
      rationale: input.rationale,
      expectedReviewVersion: input.expectedReviewVersion,
      supersedesId,
    });
    const retried = await this.prior(
      reviewId,
      userId,
      input.idempotencyKey,
      fingerprint,
    );
    if (retried) return this.get(retried, userId);
    if (
      review.status !== "completed" ||
      Number(review.version) !== input.expectedReviewVersion
    )
      throw new AppError(
        "REVIEW_VERSION_CONFLICT",
        "Review must be completed at the expected revision",
        409,
      );
    if (!review.reviewCycleId)
      throw new ValidationError("Completed review cycle is required");
    const cycle = await this.db
      .prepare(
        "SELECT status FROM technical_review_cycles WHERE id=? AND review_id=?",
      )
      .bind(review.reviewCycleId, reviewId)
      .first<{ status: string }>();
    if (cycle?.status !== "completed")
      throw new ValidationError("Decision requires a completed Review Cycle");
    if (
      (input.decisionType === "approved" ||
        input.decisionType === "approved_with_comments") &&
      (await this.blocking(review))
    )
      throw new AppError(
        "BLOCKING_ISSUES_OPEN",
        "Blocking technical issues prevent approval",
        409,
      );
    if (supersedesId) {
      if (String(review.currentDecisionId ?? "") !== supersedesId)
        throw new AppError(
          "DECISION_CHAIN_CONFLICT",
          "Only the current decision can be superseded",
          409,
        );
      const target = await this.raw(supersedesId);
      if (
        !target ||
        String(target.projectId) !== String(review.projectId) ||
        String(target.workspaceId) !== String(review.workspaceId) ||
        String(target.reviewId) !== reviewId ||
        Number(target.version) !== supersedesVersion
      )
        throw new AppError(
          "DECISION_CHAIN_CONFLICT",
          "Invalid supersede target",
          409,
        );
      if (!caps.includes("SUPERSEDE_TECHNICAL_DECISION"))
        throw new ForbiddenError();
    } else if (review.currentDecisionId)
      throw new AppError(
        "DECISION_ALREADY_EXISTS",
        "A current decision already exists; supersede it explicitly",
        409,
      );
    const now = new Date().toISOString();
    await this.db
      .prepare(
        "INSERT INTO technical_decision_counters (technical_context_id,next_number,updated_at) VALUES (?,1,?) ON CONFLICT(technical_context_id) DO NOTHING",
      )
      .bind(review.technicalContextId, now)
      .run();
    const counter = await this.db
      .prepare(
        "UPDATE technical_decision_counters SET next_number=next_number+1,updated_at=? WHERE technical_context_id=? RETURNING next_number-1 sequence",
      )
      .bind(now, review.technicalContextId)
      .first<{ sequence: number }>();
    if (!counter)
      throw new AppError(
        "TECHNICAL_NUMBERING_ERROR",
        "Decision numbering is unavailable",
        409,
      );
    const id = crypto.randomUUID(),
      sequence = Number(counter.sequence),
      number = `DEC-${String(sequence).padStart(3, "0")}`;
    const selfApproval = String(review.requestedBy) === userId;
    const eventType = supersedesId
      ? "TechnicalDecisionSuperseded"
      : input.decisionType === "approved"
        ? "TechnicalDecisionApproved"
        : input.decisionType === "approved_with_comments"
          ? "TechnicalDecisionApprovedWithComments"
          : "TechnicalDecisionRejected";
    const statements: D1PreparedStatement[] = [];
    if (supersedesId)
      statements.push(
        this.db
          .prepare(
            "UPDATE technical_decisions SET status='superseded',version=version+1 WHERE id=? AND status='current' AND version=? AND EXISTS(SELECT 1 FROM technical_reviews WHERE id=? AND version=? AND status='completed' AND current_decision_id=?)",
          )
          .bind(
            supersedesId,
            supersedesVersion,
            reviewId,
            review.version,
            supersedesId,
          ),
      );
    const issueGuard = supersedesId
      ? "EXISTS(SELECT 1 FROM technical_reviews WHERE id=? AND version=? AND status='completed' AND current_decision_id=?) AND EXISTS(SELECT 1 FROM technical_decisions WHERE id=? AND status='superseded' AND version=?)"
      : "EXISTS(SELECT 1 FROM technical_reviews WHERE id=? AND version=? AND status='completed' AND current_decision_id IS NULL)";
    const issueGuardBindings = supersedesId
      ? [
          reviewId,
          review.version,
          supersedesId,
          supersedesId,
          Number(supersedesVersion) + 1,
        ]
      : [reviewId, review.version];
    statements.push(
      this.db
        .prepare(
          `INSERT INTO technical_decisions (id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,rationale,status,supersedes_decision_id,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,metadata_json,version,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'current',?,?,?,?,?,?,?,?,?,?,?,?,1,? WHERE ${issueGuard}`,
        )
        .bind(
          id,
          review.technicalContextId,
          reviewId,
          review.reviewCycleId,
          review.workspaceId,
          review.projectId,
          sequence,
          number,
          input.decisionType,
          userId,
          now,
          input.rationale,
          supersedesId,
          review.resourceType,
          review.resourceId,
          review.fileId,
          review.fileVersionId,
          review.versionNumber,
          review.revisionId,
          review.checksum,
          review.displayName,
          input.idempotencyKey,
          fingerprint,
          JSON.stringify({ selfApproval, legalSignature: false }),
          now,
          ...issueGuardBindings,
        ),
      this.db
        .prepare(
          "UPDATE technical_reviews SET current_decision_id=?,version=version+1,updated_at=? WHERE id=? AND version=? AND status='completed'",
        )
        .bind(id, now, reviewId, review.version),
      this.db
        .prepare(
          "INSERT INTO technical_item_history (id,technical_item_id,technical_context_id,actor_user_id,action,from_status,to_status,reason,changes_json,occurred_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM technical_decisions WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          review.technicalItemId,
          review.technicalContextId,
          userId,
          supersedesId ? "TechnicalDecisionSuperseded" : eventType,
          null,
          input.decisionType,
          input.rationale,
          JSON.stringify({
            decisionId: id,
            number,
            reviewId,
            reviewCycleId: review.reviewCycleId,
            fileVersionId: review.fileVersionId,
            versionNumber: review.versionNumber,
            selfApproval,
            supersedesDecisionId: supersedesId,
          }),
          now,
          id,
        ),
      this.db
        .prepare(
          "INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) SELECT ?,?,?,?,?,'success',?,'connect-api',?,? WHERE EXISTS(SELECT 1 FROM technical_decisions WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          userId,
          supersedesId
            ? "technical_decision.supersede"
            : "technical_decision.issue",
          "technical_decision",
          id,
          correlationId,
          JSON.stringify({
            workspaceId: review.workspaceId,
            projectId: review.projectId,
            reviewId,
            reviewCycleId: review.reviewCycleId,
            decisionType: input.decisionType,
            fileVersionId: review.fileVersionId,
            selfApproval,
          }),
          now,
          id,
        ),
      this.db
        .prepare(
          "INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) SELECT ?,?,?,?, 'project',?,?,?,'pending',? WHERE EXISTS(SELECT 1 FROM technical_decisions WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          eventType,
          id,
          userId,
          review.projectId,
          JSON.stringify({
            targetUserId: review.requestedBy,
            metadata: {
              number,
              decisionType: input.decisionType,
              versionNumber: review.versionNumber,
            },
          }),
          correlationId,
          now,
          id,
        ),
    );
    const results = await this.db.batch(statements);
    const reviewUpdateIndex = supersedesId ? 2 : 1;
    if (Number(results[reviewUpdateIndex]?.meta.changes ?? 0) !== 1)
      throw new AppError(
        "DECISION_VERSION_CONFLICT",
        "Concurrent decision won",
        409,
        { expectedReviewVersion: input.expectedReviewVersion },
      );
    return this.get(id, userId);
  }
  async reopen(
    decisionId: string,
    userId: string,
    input: {
      reason: string;
      expectedDecisionVersion: number;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ) {
    const decision = await this.raw(decisionId);
    if (!decision) return null;
    const caps = await this.access(String(decision.projectId), userId);
    if (!caps?.includes("REOPEN_AFTER_DECISION")) throw new ForbiddenError();
    const fingerprint = JSON.stringify({
      reason: input.reason,
      expectedDecisionVersion: input.expectedDecisionVersion,
      expectedReviewVersion: input.expectedReviewVersion,
    });
    const prior = await this.db
      .prepare(
        "SELECT request_fingerprint fingerprint FROM technical_decision_operations WHERE decision_id=? AND actor_user_id=? AND operation='reopen' AND idempotency_key=?",
      )
      .bind(decisionId, userId, input.idempotencyKey)
      .first<{ fingerprint: string }>();
    if (prior) {
      if (prior.fingerprint !== fingerprint)
        throw new AppError(
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key was reused",
          409,
        );
      return this.get(decisionId, userId);
    }
    if (
      decision.status !== "current" ||
      Number(decision.version) !== input.expectedDecisionVersion
    )
      throw new AppError(
        "DECISION_VERSION_CONFLICT",
        "Technical decision changed",
        409,
      );
    const review = await this.review(String(decision.reviewId));
    if (
      !review ||
      review.status !== "completed" ||
      Number(review.version) !== input.expectedReviewVersion ||
      String(review.currentDecisionId) !== decisionId
    )
      throw new AppError("REVIEW_VERSION_CONFLICT", "Review changed", 409);
    const now = new Date().toISOString(),
      cycleId = crypto.randomUUID(),
      nextCycle = Number(review.currentCycle) + 1,
      nextVersion = Number(review.version) + 1;
    const statements = [
      this.db
        .prepare(
          "UPDATE technical_reviews SET status='reopened',current_cycle=?,version=version+1,updated_at=?,completed_at=NULL WHERE id=? AND version=? AND current_decision_id=? AND EXISTS(SELECT 1 FROM technical_decisions WHERE id=? AND status='current' AND version=?)",
        )
        .bind(
          nextCycle,
          now,
          review.id,
          review.version,
          decisionId,
          decisionId,
          decision.version,
        ),
      this.db
        .prepare(
          "INSERT INTO technical_review_cycles (id,review_id,sequence,status,summary,version,metadata_json,created_at,updated_at) SELECT ?,?,?,'open',?,1,'{}',?,? WHERE EXISTS(SELECT 1 FROM technical_reviews WHERE id=? AND status='reopened' AND version=? AND current_cycle=?)",
        )
        .bind(
          cycleId,
          review.id,
          nextCycle,
          input.reason,
          now,
          now,
          review.id,
          nextVersion,
          nextCycle,
        ),
      this.db
        .prepare(
          "UPDATE technical_items SET status='reopened',review_cycle_id=?,version=version+1,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM technical_review_cycles WHERE id=?)",
        )
        .bind(cycleId, now, review.technicalItemId, cycleId),
      this.db
        .prepare(
          "INSERT INTO technical_decision_operations (id,decision_id,actor_user_id,operation,idempotency_key,request_fingerprint,result_version,created_at) SELECT ?,?,?,'reopen',?,?,?,? WHERE EXISTS(SELECT 1 FROM technical_review_cycles WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          decisionId,
          userId,
          input.idempotencyKey,
          fingerprint,
          nextVersion,
          now,
          cycleId,
        ),
      this.db
        .prepare(
          "INSERT INTO technical_item_history (id,technical_item_id,technical_context_id,actor_user_id,action,from_status,to_status,reason,changes_json,occurred_at) SELECT ?,?,?,?,?,'completed','reopened',?,?,? WHERE EXISTS(SELECT 1 FROM technical_review_cycles WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          review.technicalItemId,
          review.technicalContextId,
          userId,
          "TechnicalDecisionProcessReopened",
          input.reason,
          JSON.stringify({ decisionId, cycle: nextCycle }),
          now,
          cycleId,
        ),
      this.db
        .prepare(
          "INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) SELECT ?,?,?,'technical_decision',?,'success',?,'connect-api',?,? WHERE EXISTS(SELECT 1 FROM technical_review_cycles WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          userId,
          "technical_decision.reopen",
          decisionId,
          correlationId,
          JSON.stringify({
            projectId: review.projectId,
            reviewId: review.id,
            cycle: nextCycle,
          }),
          now,
          cycleId,
        ),
      this.db
        .prepare(
          "INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) SELECT ?, 'TechnicalDecisionProcessReopened',?,?, 'project',?,?,?,'pending',? WHERE EXISTS(SELECT 1 FROM technical_review_cycles WHERE id=?)",
        )
        .bind(
          crypto.randomUUID(),
          decisionId,
          userId,
          review.projectId,
          JSON.stringify({
            metadata: { number: decision.number, cycle: nextCycle },
          }),
          correlationId,
          now,
          cycleId,
        ),
    ];
    const results = await this.db.batch(statements);
    if (Number(results[0]?.meta.changes ?? 0) !== 1)
      throw new AppError(
        "DECISION_VERSION_CONFLICT",
        "Concurrent reopen won",
        409,
      );
    return this.get(decisionId, userId);
  }
  async summary(projectId: string, userId: string) {
    const caps = await this.access(projectId, userId);
    if (!caps?.includes("VIEW_TECHNICAL_DECISION"))
      throw new NotFoundError("Project");
    const row = await this.db
      .prepare(
        `SELECT SUM(CASE WHEN r.status='completed' AND r.current_decision_id IS NULL THEN 1 ELSE 0 END) awaitingDecision,SUM(CASE WHEN d.status='current' AND d.decision_type='approved' THEN 1 ELSE 0 END) approved,SUM(CASE WHEN d.status='current' AND d.decision_type='approved_with_comments' THEN 1 ELSE 0 END) approvedWithComments,SUM(CASE WHEN d.status='current' AND d.decision_type='rejected' THEN 1 ELSE 0 END) rejected,SUM(CASE WHEN d.status='current' AND d.file_version_id IS NOT NULL AND lf.current_version_id<>d.file_version_id THEN 1 ELSE 0 END) newerVersionPending FROM technical_reviews r LEFT JOIN technical_decisions d ON d.id=r.current_decision_id LEFT JOIN logical_files lf ON lf.id=d.file_id WHERE r.project_id=?`,
      )
      .bind(projectId)
      .first<Row>();
    return {
      awaitingDecision: Number(row?.awaitingDecision ?? 0),
      approved: Number(row?.approved ?? 0),
      approvedWithComments: Number(row?.approvedWithComments ?? 0),
      rejected: Number(row?.rejected ?? 0),
      newerVersionPending: Number(row?.newerVersionPending ?? 0),
    };
  }
}
