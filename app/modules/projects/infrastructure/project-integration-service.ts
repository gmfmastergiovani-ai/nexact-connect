import { NotFoundError } from "@/app/core/http/errors";
import type { Project } from "../domain/project";
import type { ProjectRepository } from "../application/ports";

type Row = Record<string, unknown>;

export class ProjectIntegrationService {
  constructor(
    private readonly db: D1Database,
    private readonly projects: ProjectRepository,
  ) {}

  async home(projectId: string, userId: string, correlationId: string) {
    const started = performance.now();
    const project = await this.projects.findById(projectId, userId);
    if (!project) throw new NotFoundError("Project");
    const context = await this.ensureContext(project, userId, correlationId);
    await this.db
      .prepare(
        `INSERT INTO user_recent_resources (id,user_id,workspace_id,resource_type,resource_id,accessed_at)
      VALUES (?,?,?,'project',?,?) ON CONFLICT(user_id,resource_type,resource_id) DO UPDATE SET workspace_id=excluded.workspace_id,accessed_at=excluded.accessed_at`,
      )
      .bind(
        crypto.randomUUID(),
        userId,
        project.workspaceId,
        project.id,
        new Date().toISOString(),
      )
      .run();
    const [
      files,
      messages,
      activity,
      team,
      technical,
      participants,
      reviewSummary,
      decisionSummary,
    ] = await Promise.all([
      this.db
        .prepare(
          `SELECT lf.id,lf.display_name name,lf.extension,lf.size_bytes sizeBytes,lf.updated_at updatedAt,lf.current_version_id currentVersionId,lf.content_version_number contentVersionNumber
        FROM logical_files lf JOIN file_links fl ON fl.file_id=lf.id AND fl.deleted_at IS NULL
        WHERE fl.context_type='project' AND fl.context_id=? AND lf.status='active' ORDER BY lf.updated_at DESC LIMIT 6`,
        )
        .bind(projectId)
        .all<Row>(),
      this.db
        .prepare(
          `SELECT m.id,m.body,m.created_at createdAt,u.display_name senderName,m.conversation_id conversationId
        FROM messages m JOIN user_profiles u ON u.id=m.sender_user_id WHERE m.conversation_id=? AND m.deleted_at IS NULL ORDER BY m.created_at DESC LIMIT 5`,
        )
        .bind(context.conversationId)
        .all<Row>(),
      this.db
        .prepare(
          `SELECT de.id,de.event_type eventType,de.occurred_at occurredAt,u.display_name actorName,de.payload_json payloadJson
        FROM domain_events de JOIN user_profiles u ON u.id=de.actor_user_id
        WHERE (de.context_type='project' AND de.context_id=?) OR (de.context_type IN ('file','conversation') AND json_extract(de.payload_json,'$.projectId')=?)
        ORDER BY de.occurred_at DESC LIMIT 8`,
        )
        .bind(projectId, projectId)
        .all<Row>(),
      this.db
        .prepare(
          `SELECT COUNT(DISTINCT subject.user_id) memberCount FROM (
        SELECT pm.user_id FROM project_memberships pm WHERE pm.project_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)
        UNION SELECT tm.user_id FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=? AND pt.status='active'
        UNION SELECT wm.user_id FROM workspace_memberships wm WHERE wm.workspace_id=? AND wm.status='active' AND ? IN ('workspace','organization','public')
      ) subject`,
        )
        .bind(projectId, projectId, project.workspaceId, project.visibility)
        .first<{ memberCount: number }>(),
      this.db
        .prepare(
          `SELECT COUNT(DISTINCT tc.id) contextCount,COUNT(ti.id) itemCount,SUM(CASE WHEN ti.status IN ('open','in_progress','answered','reopened') AND ti.archived_at IS NULL THEN 1 ELSE 0 END) openItems FROM technical_contexts tc LEFT JOIN technical_items ti ON ti.technical_context_id=tc.id WHERE tc.project_id=? AND tc.archived_at IS NULL`,
        )
        .bind(projectId)
        .first<{
          contextCount: number;
          itemCount: number;
          openItems: number;
        }>(),
      this.db
        .prepare(
          `SELECT DISTINCT u.id,u.display_name displayName FROM user_profiles u JOIN (
        SELECT p.owner_user_id user_id FROM projects p WHERE p.id=?
        UNION SELECT wm.user_id FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.status='active' WHERE p.id=? AND (p.visibility IN ('workspace','organization','public') OR wm.role IN ('owner','administrator'))
        UNION SELECT pm.user_id FROM project_memberships pm WHERE pm.project_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)
        UNION SELECT tm.user_id FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=? AND pt.status='active'
      ) access ON access.user_id=u.id WHERE u.status='active' ORDER BY u.display_name LIMIT 250`,
        )
        .bind(projectId, projectId, projectId, projectId)
        .all<{ id: string; displayName: string }>(),
      this.db
        .prepare(
          `SELECT SUM(CASE WHEN r.status IN ('requested','in_review','responded','reopened') AND EXISTS(SELECT 1 FROM technical_review_assignments a WHERE a.review_id=r.id AND a.reviewer_id=? AND a.status='active') THEN 1 ELSE 0 END) awaitingMyReview,SUM(CASE WHEN r.status='changes_requested' THEN 1 ELSE 0 END) changesRequested,SUM(CASE WHEN r.due_at<CURRENT_TIMESTAMP AND r.status NOT IN ('completed','cancelled') THEN 1 ELSE 0 END) overdue FROM technical_reviews r WHERE r.project_id=?`,
        )
        .bind(userId, projectId)
        .first<{
          awaitingMyReview: number;
          changesRequested: number;
          overdue: number;
        }>(),
      this.db
        .prepare(
          `SELECT SUM(CASE WHEN r.status='completed' AND r.current_decision_id IS NULL THEN 1 ELSE 0 END) awaitingDecision,SUM(CASE WHEN d.status='current' AND d.decision_type='approved' THEN 1 ELSE 0 END) approved,SUM(CASE WHEN d.status='current' AND d.decision_type='approved_with_comments' THEN 1 ELSE 0 END) approvedWithComments,SUM(CASE WHEN d.status='current' AND d.decision_type='rejected' THEN 1 ELSE 0 END) rejected,SUM(CASE WHEN d.status='current' AND d.file_version_id IS NOT NULL AND lf.current_version_id<>d.file_version_id THEN 1 ELSE 0 END) newerVersionPending FROM technical_reviews r LEFT JOIN technical_decisions d ON d.id=r.current_decision_id LEFT JOIN logical_files lf ON lf.id=d.file_id WHERE r.project_id=?`,
        )
        .bind(projectId)
        .first<Row>(),
    ]);
    return {
      projectId,
      workspaceId: project.workspaceId,
      currentUserId: userId,
      context,
      recentFiles: files.results,
      recentMessages: messages.results,
      activity: activity.results,
      team: { memberCount: Number(team?.memberCount ?? 0) },
      technicalParticipants: participants.results,
      technicalContext: {
        status: "available",
        contextCount: Number(technical?.contextCount ?? 0),
        itemCount: Number(technical?.itemCount ?? 0),
        openItems: Number(technical?.openItems ?? 0),
        href: `/projects/${projectId}#project-technical`,
      },
      reviewSummary: {
        awaitingMyReview: Number(reviewSummary?.awaitingMyReview ?? 0),
        changesRequested: Number(reviewSummary?.changesRequested ?? 0),
        overdue: Number(reviewSummary?.overdue ?? 0),
      },
      decisionSummary: {
        awaitingDecision: Number(decisionSummary?.awaitingDecision ?? 0),
        approved: Number(decisionSummary?.approved ?? 0),
        approvedWithComments: Number(
          decisionSummary?.approvedWithComments ?? 0,
        ),
        rejected: Number(decisionSummary?.rejected ?? 0),
        newerVersionPending: Number(decisionSummary?.newerVersionPending ?? 0),
      },
      performanceMs: Math.round(performance.now() - started),
    };
  }

  private async ensureContext(
    project: Project,
    userId: string,
    correlationId: string,
  ) {
    const now = new Date().toISOString();
    let cloud = await this.db
      .prepare(
        "SELECT id FROM cloud_spaces WHERE scope_type='project' AND scope_id=? AND product='connect' AND status='active'",
      )
      .bind(project.id)
      .first<{ id: string }>();
    if (!cloud) {
      const id = crypto.randomUUID();
      await this.db
        .prepare(
          "INSERT INTO cloud_spaces (id,scope_type,scope_id,product,name,quota_bytes,used_bytes,status,version,created_at,updated_at) VALUES (?,'project',?,'connect',?,10737418240,0,'active',1,?,?) ON CONFLICT(scope_type,scope_id,product) DO NOTHING",
        )
        .bind(id, project.id, `${project.name} · NEXACT Cloud`, now, now)
        .run();
      cloud = await this.db
        .prepare(
          "SELECT id FROM cloud_spaces WHERE scope_type='project' AND scope_id=? AND product='connect'",
        )
        .bind(project.id)
        .first<{ id: string }>();
    }
    if (!cloud) throw new Error("Project Cloud provisioning failed");
    let root = project.cloudRootFolderId
      ? await this.db
          .prepare(
            "SELECT id FROM cloud_folders WHERE id=? AND cloud_space_id=? AND status='active'",
          )
          .bind(project.cloudRootFolderId, cloud.id)
          .first<{ id: string }>()
      : null;
    if (!root) {
      const id = crypto.randomUUID();
      await this.db
        .prepare(
          "INSERT INTO cloud_folders (id,cloud_space_id,parent_folder_id,name,description,folder_type,metadata_json,status,version,created_by_user_id,created_at,updated_at) VALUES (?,?,NULL,?,'Raiz lógica do Projeto','project_root',?,'active',1,?,?,?) ON CONFLICT DO NOTHING",
        )
        .bind(
          id,
          cloud.id,
          project.name,
          JSON.stringify({
            projectId: project.id,
            workspaceId: project.workspaceId,
            classification: "internal",
          }),
          project.ownerUserId,
          now,
          now,
        )
        .run();
      root = await this.db
        .prepare(
          "SELECT id FROM cloud_folders WHERE cloud_space_id=? AND folder_type='project_root' AND status='active' ORDER BY created_at LIMIT 1",
        )
        .bind(cloud.id)
        .first<{ id: string }>();
      if (root)
        await this.db
          .prepare(
            "UPDATE projects SET cloud_root_folder_id=?,updated_at=? WHERE id=? AND (cloud_root_folder_id IS NULL OR cloud_root_folder_id!=?)",
          )
          .bind(root.id, now, project.id, root.id)
          .run();
    }
    if (!root) throw new Error("Project root provisioning failed");
    let conversation = await this.db
      .prepare(
        "SELECT resource_id id FROM project_resource_bindings WHERE project_id=? AND resource_type='conversation' AND status='active'",
      )
      .bind(project.id)
      .first<{ id: string }>();
    let group = await this.db
      .prepare(
        "SELECT resource_id id FROM project_resource_bindings WHERE project_id=? AND resource_type='group' AND status='active'",
      )
      .bind(project.id)
      .first<{ id: string }>();
    if (!conversation || !group) {
      const groupId = crypto.randomUUID(),
        conversationId = crypto.randomUUID();
      await this.db.batch([
        this.db
          .prepare(
            "INSERT INTO conversations (id,kind,direct_key,created_by,created_at,updated_at) VALUES (?,'group',?,?,?,?) ON CONFLICT(direct_key) DO NOTHING",
          )
          .bind(
            conversationId,
            `project:${project.id}`,
            project.ownerUserId,
            now,
            now,
          ),
        this.db
          .prepare(
            "INSERT INTO groups (id,conversation_id,name,description,category,privacy,settings_json,owner_user_id,created_at,updated_at) SELECT ?,id,?,'Conversa principal do Projeto','project','private',?,?,?,? FROM conversations WHERE direct_key=? ON CONFLICT DO NOTHING",
          )
          .bind(
            groupId,
            project.name,
            JSON.stringify({
              projectId: project.id,
              workspaceId: project.workspaceId,
              systemManaged: true,
            }),
            project.ownerUserId,
            now,
            now,
            `project:${project.id}`,
          ),
      ]);
      conversation = await this.db
        .prepare("SELECT id FROM conversations WHERE direct_key=?")
        .bind(`project:${project.id}`)
        .first<{ id: string }>();
      group = await this.db
        .prepare("SELECT id FROM groups WHERE conversation_id=?")
        .bind(conversation!.id)
        .first<{ id: string }>();
    }
    const bindings = [
      ...[
        { type: "cloud_space", id: cloud.id },
        { type: "cloud_root", id: root.id },
        { type: "group", id: group!.id },
        { type: "conversation", id: conversation!.id },
      ],
    ];
    for (const binding of bindings)
      await this.db
        .prepare(
          `INSERT INTO project_resource_bindings (id,workspace_id,project_id,resource_type,resource_id,status,metadata_json,created_by_user_id,created_at,updated_at) VALUES (?,?,?,?,?,'active',?,?,?,?) ON CONFLICT(project_id,resource_type) DO UPDATE SET resource_id=excluded.resource_id,status='active',revoked_at=NULL,updated_at=excluded.updated_at`,
        )
        .bind(
          crypto.randomUUID(),
          project.workspaceId,
          project.id,
          binding.type,
          binding.id,
          JSON.stringify({ source: "nex-con-28" }),
          userId,
          now,
          now,
        )
        .run();
    await this.syncParticipants(project.id, conversation!.id, group!.id, now);
    await this.db
      .prepare(
        `INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      SELECT ?,?,'project.context.provisioned','project',?,'success',?,'project-integration',?,? WHERE NOT EXISTS (
        SELECT 1 FROM audit_events WHERE action='project.context.provisioned' AND resource_type='project' AND resource_id=?
      )`,
      )
      .bind(
        crypto.randomUUID(),
        userId,
        project.id,
        correlationId,
        JSON.stringify({
          cloudRootId: root.id,
          conversationId: conversation!.id,
        }),
        now,
        project.id,
      )
      .run()
      .catch(() => undefined);
    return {
      cloudSpaceId: cloud.id,
      cloudRootFolderId: root.id,
      groupId: group!.id,
      conversationId: conversation!.id,
    };
  }

  private async syncParticipants(
    projectId: string,
    conversationId: string,
    groupId: string,
    now: string,
  ) {
    const access = `SELECT DISTINCT subject.user_id FROM (SELECT p.owner_user_id user_id FROM projects p WHERE p.id=? UNION SELECT wm.user_id FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.status='active' WHERE p.id=? AND (p.visibility IN ('workspace','organization','public') OR wm.role IN ('owner','administrator')) UNION SELECT pm.user_id FROM project_memberships pm WHERE pm.project_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) UNION SELECT tm.user_id FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=? AND pt.status='active') subject`;
    await this.db.batch([
      this.db
        .prepare(
          `INSERT INTO conversation_participants (conversation_id,user_id,joined_at,archived_at) SELECT ?,user_id,?,NULL FROM (${access}) WHERE true ON CONFLICT(conversation_id,user_id) DO UPDATE SET archived_at=NULL`,
        )
        .bind(conversationId, now, projectId, projectId, projectId, projectId),
      this.db
        .prepare(
          `UPDATE conversation_participants SET archived_at=? WHERE conversation_id=? AND user_id NOT IN (${access})`,
        )
        .bind(now, conversationId, projectId, projectId, projectId, projectId),
      this.db
        .prepare(
          `INSERT INTO group_memberships (id,group_id,user_id,role,status,joined_at) SELECT lower(hex(randomblob(16))),?,user_id,CASE WHEN user_id=(SELECT owner_user_id FROM projects WHERE id=?) THEN 'owner' ELSE 'member' END,'active',? FROM (${access}) WHERE true ON CONFLICT(group_id,user_id) DO UPDATE SET status='active'`,
        )
        .bind(
          groupId,
          projectId,
          now,
          projectId,
          projectId,
          projectId,
          projectId,
        ),
      this.db
        .prepare(
          `UPDATE group_memberships SET status='removed' WHERE group_id=? AND user_id NOT IN (${access}) AND status='active'`,
        )
        .bind(groupId, projectId, projectId, projectId, projectId),
    ]);
  }
}
