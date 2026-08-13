import { NotFoundError } from "@/app/core/http/errors";
import type { SearchResult } from "../domain/search";
type Scope = { workspaceId?: string; projectId?: string };
export class ContextualSearchFilter {
  constructor(private readonly db: D1Database) {}
  async filter(userId: string, scope: Scope, items: SearchResult[]) {
    if (!scope.projectId && !scope.workspaceId) return items;
    const workspaceId = scope.projectId
      ? await this.authorizedProject(userId, scope.projectId)
      : await this.authorizedWorkspace(userId, scope.workspaceId!);
    const decisions = await Promise.all(
      items.map((item) =>
        this.allowed(item, userId, { ...scope, workspaceId }),
      ),
    );
    return items.filter((_, index) => decisions[index]);
  }
  private async authorizedWorkspace(userId: string, workspaceId: string) {
    const row = await this.db
      .prepare(
        "SELECT w.id FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE w.id=? AND w.status!='deleted'",
      )
      .bind(userId, workspaceId)
      .first<{ id: string }>();
    if (!row) throw new NotFoundError("Workspace");
    return row.id;
  }
  private async authorizedProject(userId: string, projectId: string) {
    const row = await this.db
      .prepare(
        `SELECT p.workspace_id workspaceId FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.id=? AND w.status!='deleted' AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))`,
      )
      .bind(userId, projectId, userId, userId, userId)
      .first<{ workspaceId: string }>();
    if (!row) throw new NotFoundError("Project");
    return row.workspaceId;
  }
  private async allowed(
    item: SearchResult,
    userId: string,
    scope: Scope & { workspaceId: string },
  ) {
    const project = scope.projectId ?? null;
    switch (item.type) {
      case "projects":
        return project
          ? item.id === project
          : Boolean(
              await this.db
                .prepare(
                  "SELECT 1 ok FROM projects WHERE id=? AND workspace_id=?",
                )
                .bind(item.id, scope.workspaceId)
                .first(),
            );
      case "technical_items":
        return Boolean(
          await this.db
            .prepare(
              "SELECT 1 ok FROM technical_items WHERE id=? AND workspace_id=? AND archived_at IS NULL AND (? IS NULL OR project_id=?)",
            )
            .bind(item.id, scope.workspaceId, project, project)
            .first(),
        );
      case "files":
        return Boolean(
          await this.db
            .prepare(
              `SELECT 1 ok FROM file_links fl JOIN projects p ON p.id=fl.context_id WHERE fl.file_id=? AND fl.context_type='project' AND fl.deleted_at IS NULL AND p.workspace_id=? AND (? IS NULL OR p.id=?)`,
            )
            .bind(item.id, scope.workspaceId, project, project)
            .first(),
        );
      case "conversations":
      case "groups":
        return Boolean(
          await this.db
            .prepare(
              `SELECT 1 ok FROM project_resource_bindings b WHERE b.resource_type=? AND b.resource_id=? AND b.workspace_id=? AND b.status='active' AND (? IS NULL OR b.project_id=?)`,
            )
            .bind(
              item.type === "groups" ? "group" : "conversation",
              item.id,
              scope.workspaceId,
              project,
              project,
            )
            .first(),
        );
      case "messages":
        return Boolean(
          await this.db
            .prepare(
              `SELECT 1 ok FROM messages m JOIN project_resource_bindings b ON b.resource_type='conversation' AND b.resource_id=m.conversation_id AND b.status='active' WHERE m.id=? AND b.workspace_id=? AND (? IS NULL OR b.project_id=?)`,
            )
            .bind(item.id, scope.workspaceId, project, project)
            .first(),
        );
      case "people":
        return Boolean(
          await this.db
            .prepare(
              `SELECT 1 ok FROM workspace_memberships wm WHERE wm.user_id=? AND wm.workspace_id=? AND wm.status='active' AND (? IS NULL OR EXISTS(SELECT 1 FROM projects p WHERE p.id=? AND p.workspace_id=wm.workspace_id AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=wm.user_id OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=wm.user_id AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=wm.user_id AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))))`,
            )
            .bind(item.id, scope.workspaceId, project, project)
            .first(),
        );
      default:
        return false;
    }
  }
}
