import { NotFoundError, ValidationError } from "../../../core/http/errors.ts";
import type {
  TechnicalCenterRepository,
  TechnicalCenterResult,
} from "../application/technical-center-ports.ts";
import type {
  TechnicalCenterItem,
  TechnicalCenterQuery,
} from "../domain/technical-center.ts";
import { technicalCapabilities } from "../domain/technical-context-policy.ts";

type Row = Record<string, unknown>;
type ProjectAccess = { id: string; workspaceId: string; name: string; canDecide: boolean };

const terminalItems = "'resolved','closed','cancelled'";
const terminalReviews = "'completed','cancelled'";
const priorityOrder = "CASE priority WHEN 'critical' THEN 4 WHEN 'high' THEN 3 WHEN 'normal' THEN 2 ELSE 1 END";

function marks(values: readonly unknown[]) {
  return values.map(() => "?").join(",");
}
function item(row: Row): TechnicalCenterItem {
  const analysedVersion = row.analysedVersion == null ? null : Number(row.analysedVersion);
  const currentVersion = row.currentVersion == null ? null : Number(row.currentVersion);
  return {
    id: String(row.id),
    kind: row.kind as TechnicalCenterItem["kind"],
    number: String(row.number),
    title: String(row.title),
    description: String(row.description ?? ""),
    workspaceId: String(row.workspaceId),
    projectId: String(row.projectId),
    projectName: String(row.projectName),
    type: String(row.type),
    status: String(row.status),
    priority: row.priority ? String(row.priority) : null,
    responsibleId: row.responsibleId ? String(row.responsibleId) : null,
    responsibleName: row.responsibleName ? String(row.responsibleName) : null,
    reviewerId: row.reviewerId ? String(row.reviewerId) : null,
    reviewerName: row.reviewerName ? String(row.reviewerName) : null,
    deciderId: row.deciderId ? String(row.deciderId) : null,
    deciderName: row.deciderName ? String(row.deciderName) : null,
    dueAt: row.dueAt ? String(row.dueAt) : null,
    overdue: Boolean(row.overdue),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    resourceType: String(row.resourceType),
    resourceId: String(row.resourceId),
    resourceLabel: String(row.resourceLabel),
    analysedVersion,
    currentVersion,
    result: row.result ? String(row.result) : null,
    newerVersionPending:
      analysedVersion !== null && currentVersion !== null && currentVersion > analysedVersion,
    href: String(row.href),
  };
}

const unionSql = `
SELECT ti.id,'technical_item' kind,ti.number,ti.title,ti.description,ti.workspace_id workspaceId,ti.project_id projectId,p.name projectName,ti.type,ti.status,ti.priority,
 ti.assignee_id responsibleId,assignee.display_name responsibleName,NULL reviewerId,NULL reviewerName,NULL deciderId,NULL deciderName,ti.due_at dueAt,
 CASE WHEN ti.due_at<CURRENT_TIMESTAMP AND ti.status NOT IN (${terminalItems}) THEN 1 ELSE 0 END overdue,ti.created_at createdAt,ti.updated_at updatedAt,
 ti.resource_type resourceType,ti.resource_id resourceId,ti.resource_label resourceLabel,ti.resource_version analysedVersion,
 CASE WHEN ti.resource_type IN ('file','file_version') THEN lf.content_version_number ELSE ti.resource_version END currentVersion,NULL result,
 '/projects/'||ti.project_id||'?technicalItem='||ti.id||'#project-technical' href
FROM technical_items ti JOIN projects p ON p.id=ti.project_id LEFT JOIN user_profiles assignee ON assignee.id=ti.assignee_id LEFT JOIN cloud_file_versions tiv ON ti.resource_type='file_version' AND tiv.id=ti.resource_id LEFT JOIN logical_files lf ON lf.id=CASE WHEN ti.resource_type='file' THEN ti.resource_id WHEN ti.resource_type='file_version' THEN tiv.file_id ELSE NULL END
WHERE ti.archived_at IS NULL
UNION ALL
SELECT r.id,'review' kind,r.number,r.title,r.description,r.workspace_id workspaceId,r.project_id projectId,p.name projectName,'review' type,r.status,r.priority,
 r.requested_by responsibleId,requester.display_name responsibleName,r.lead_reviewer_id reviewerId,reviewer.display_name reviewerName,NULL deciderId,NULL deciderName,r.due_at dueAt,
 CASE WHEN r.due_at<CURRENT_TIMESTAMP AND r.status NOT IN (${terminalReviews}) THEN 1 ELSE 0 END overdue,r.created_at createdAt,r.updated_at updatedAt,
 r.resource_type resourceType,r.resource_id resourceId,r.resource_display_name resourceLabel,r.original_version_number analysedVersion,lf.content_version_number currentVersion,NULL result,
 '/projects/'||r.project_id||'?technicalReview='||r.id||'#project-technical' href
FROM technical_reviews r JOIN projects p ON p.id=r.project_id JOIN user_profiles requester ON requester.id=r.requested_by LEFT JOIN user_profiles reviewer ON reviewer.id=r.lead_reviewer_id LEFT JOIN logical_files lf ON lf.id=r.file_id
UNION ALL
SELECT d.id,'decision' kind,d.number,d.resource_display_name title,d.rationale description,d.workspace_id workspaceId,d.project_id projectId,p.name projectName,'decision' type,d.status,NULL priority,
 NULL responsibleId,NULL responsibleName,NULL reviewerId,NULL reviewerName,d.decided_by deciderId,decider.display_name deciderName,NULL dueAt,0 overdue,d.created_at createdAt,d.decided_at updatedAt,
 d.resource_type resourceType,d.resource_id resourceId,d.resource_display_name resourceLabel,d.version_number analysedVersion,lf.content_version_number currentVersion,d.decision_type result,
 '/projects/'||d.project_id||'?technicalDecision='||d.id||'#project-technical' href
FROM technical_decisions d JOIN projects p ON p.id=d.project_id JOIN user_profiles decider ON decider.id=d.decided_by LEFT JOIN logical_files lf ON lf.id=d.file_id`;

export class D1TechnicalCenterRepository implements TechnicalCenterRepository {
  private readonly db: D1Database;
  constructor(db: D1Database) { this.db = db; }

  private async projects(userId: string, query: TechnicalCenterQuery) {
    if (query.workspaceId) {
      const workspace = await this.db.prepare("SELECT 1 ok FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE w.id=? AND w.status!='deleted'").bind(userId, query.workspaceId).first();
      if (!workspace) throw new NotFoundError("Technical center");
    }
    const values: unknown[] = [userId, userId, userId, userId];
    let where = "w.status!='deleted' AND p.status!='archived'";
    if (query.workspaceId) { where += " AND p.workspace_id=?"; values.push(query.workspaceId); }
    if (query.projectId) { where += " AND p.id=?"; values.push(query.projectId); }
    const rows = await this.db.prepare(`SELECT p.id,p.workspace_id workspaceId,p.name,p.status projectStatus,p.visibility projectVisibility,w.status workspaceStatus,wm.role workspaceRole,
      CASE WHEN p.owner_user_id=? THEN 1 ELSE 0 END owner,
      (SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) directRole,
      (SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active' LIMIT 1) teamRole
      FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE ${where}`).bind(...values).all<Row>();
    const projects: ProjectAccess[] = [];
    for (const row of rows.results) {
      const capabilities = technicalCapabilities({
        projectStatus: String(row.projectStatus), projectVisibility: String(row.projectVisibility), workspaceStatus: String(row.workspaceStatus), workspaceRole: String(row.workspaceRole),
        owner: Boolean(row.owner), directRole: row.directRole ? String(row.directRole) : null, teamRole: row.teamRole ? String(row.teamRole) : null,
      });
      if (capabilities.includes("VIEW_TECHNICAL_CONTEXT")) projects.push({ id: String(row.id), workspaceId: String(row.workspaceId), name: String(row.name), canDecide: capabilities.includes("CREATE_TECHNICAL_DECISION") });
    }
    if (query.projectId && !projects.some((project) => project.id === query.projectId)) throw new NotFoundError("Technical center");
    return projects;
  }

  private async list(userId: string, projectIds: string[], query: TechnicalCenterQuery, limit: number, offset: number) {
    if (!projectIds.length) return [];
    const values: unknown[] = [...projectIds];
    const where = [`projectId IN (${marks(projectIds)})`];
    if (query.view === "mine") { where.push("(responsibleId=? OR reviewerId=? OR deciderId=?)"); values.push(userId, userId, userId); }
    if (query.view === "pending") { where.push(`kind='technical_item' AND responsibleId=? AND status NOT IN (${terminalItems})`); values.push(userId); }
    if (query.view === "requests") where.push("kind='technical_item' AND type='request'");
    if (query.view === "reviews") where.push("kind='review'");
    if (query.view === "decisions") where.push("kind='decision'");
    if (query.type) { where.push(query.type === "decision" ? "kind='decision'" : "type=?"); if (query.type !== "decision") values.push(query.type); }
    if (query.status) { where.push("(status=? OR result=?)"); values.push(query.status, query.status); }
    if (query.priority) { where.push("priority=?"); values.push(query.priority); }
    if (query.responsibleId) { where.push("responsibleId=?"); values.push(query.responsibleId); }
    if (query.reviewerId) { where.push("reviewerId=?"); values.push(query.reviewerId); }
    if (query.deciderId) { where.push("deciderId=?"); values.push(query.deciderId); }
    if (query.dueFrom) { where.push("dueAt>=?"); values.push(query.dueFrom); }
    if (query.dueTo) { where.push("dueAt<=?"); values.push(query.dueTo); }
    if (query.overdue) where.push("overdue=1");
    const column = { priority: priorityOrder, dueAt: "COALESCE(dueAt,'9999-12-31T23:59:59.999Z')", updatedAt: "updatedAt", createdAt: "createdAt" }[query.sort];
    values.push(limit, offset);
    const rows = await this.db.prepare(`SELECT * FROM (${unionSql}) center WHERE ${where.join(" AND ")} ORDER BY ${column} ${query.direction.toUpperCase()},updatedAt DESC,id DESC LIMIT ? OFFSET ?`).bind(...values).all<Row>();
    return rows.results.map(item);
  }

  private async summary(userId: string, projects: ProjectAccess[]) {
    const ids = projects.map((project) => project.id);
    if (!ids.length) return { myPending: 0, awaitingResponse: 0, awaitingReview: 0, awaitingDecision: 0, overdue: 0, priority: 0 };
    const placeholders = marks(ids);
    const [items, reviews, decisions] = await Promise.all([
      this.db.prepare(`SELECT SUM(CASE WHEN assignee_id=? AND status NOT IN (${terminalItems}) THEN 1 ELSE 0 END) myPending,SUM(CASE WHEN due_at<CURRENT_TIMESTAMP AND status NOT IN (${terminalItems}) THEN 1 ELSE 0 END) overdue,SUM(CASE WHEN priority IN ('high','critical') AND status NOT IN (${terminalItems}) THEN 1 ELSE 0 END) priority FROM technical_items WHERE archived_at IS NULL AND project_id IN (${placeholders})`).bind(userId, ...ids).first<Row>(),
      this.db.prepare(`SELECT SUM(CASE WHEN status='changes_requested' AND requested_by=? THEN 1 ELSE 0 END) awaitingResponse,SUM(CASE WHEN status IN ('requested','in_review','responded','reopened') AND EXISTS(SELECT 1 FROM technical_review_assignments a WHERE a.review_id=technical_reviews.id AND a.reviewer_id=? AND a.status='active') THEN 1 ELSE 0 END) awaitingReview,SUM(CASE WHEN due_at<CURRENT_TIMESTAMP AND status NOT IN (${terminalReviews}) THEN 1 ELSE 0 END) overdue,SUM(CASE WHEN priority IN ('high','critical') AND status NOT IN (${terminalReviews}) THEN 1 ELSE 0 END) priority FROM technical_reviews WHERE project_id IN (${placeholders})`).bind(userId, userId, ...ids).first<Row>(),
      this.awaitingDecision(projects.filter((project) => project.canDecide).map((project) => project.id)),
    ]);
    return { myPending: Number(items?.myPending ?? 0), awaitingResponse: Number(reviews?.awaitingResponse ?? 0), awaitingReview: Number(reviews?.awaitingReview ?? 0), awaitingDecision: decisions, overdue: Number(items?.overdue ?? 0) + Number(reviews?.overdue ?? 0), priority: Number(items?.priority ?? 0) + Number(reviews?.priority ?? 0) };
  }

  private async awaitingDecision(ids: string[]) {
    if (!ids.length) return 0;
    const row = await this.db.prepare(`SELECT COUNT(*) count FROM technical_reviews WHERE project_id IN (${marks(ids)}) AND status='completed' AND current_decision_id IS NULL`).bind(...ids).first<{ count: number }>();
    return Number(row?.count ?? 0);
  }

  async get(userId: string, query: TechnicalCenterQuery): Promise<TechnicalCenterResult> {
    const started = performance.now();
    const projects = await this.projects(userId, query);
    const authorizationMs = performance.now() - started;
    const ids = projects.map((project) => project.id);
    const offset = query.cursor ? Number(query.cursor) : 0;
    if (!Number.isInteger(offset) || offset < 0 || offset > 100000) throw new ValidationError("Invalid cursor");
    const aggregationStarted = performance.now();
    const [summary, listed, recent] = await Promise.all([
      this.summary(userId, projects),
      this.list(userId, ids, query, query.limit + 1, offset),
      Promise.allSettled([
        this.list(userId, ids, { ...query, view: "reviews", type: undefined, status: undefined, priority: undefined, overdue: undefined, sort: "updatedAt", direction: "desc" }, 5, 0),
        this.list(userId, ids, { ...query, view: "decisions", type: undefined, status: undefined, priority: undefined, overdue: undefined, sort: "updatedAt", direction: "desc" }, 5, 0),
      ]),
    ]);
    const hasMore = listed.length > query.limit;
    const recentReviews = recent[0].status === "fulfilled" ? recent[0].value : [];
    const recentDecisions = recent[1].status === "fulfilled" ? recent[1].value : [];
    const aggregationMs = performance.now() - aggregationStarted;
    return {
      summary, items: listed.slice(0, query.limit), recentReviews, recentDecisions,
      nextCursor: hasMore ? String(offset + query.limit) : null,
      scope: { type: query.scope, workspaceId: query.workspaceId ?? null, projectId: query.projectId ?? null },
      partial: { recentReviews: recent[0].status === "rejected", recentDecisions: recent[1].status === "rejected" },
      performance: { totalMs: Math.round(performance.now() - started), authorizationMs: Math.round(authorizationMs), aggregationMs: Math.round(aggregationMs) },
    };
  }
}
