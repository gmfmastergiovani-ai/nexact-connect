import { ForbiddenError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { GroupRepositoryPort } from "../application/ports";
import type { CreateGroupInput, GroupMemberView, GroupPrivacy, GroupRole, GroupSummary } from "../domain/group";

const ROLES = new Set<GroupRole>(["owner", "administrator", "moderator", "member", "guest"]);

export class D1GroupRepository implements GroupRepositoryPort {
  constructor(private readonly db: D1Database) {}

  async list(userId: string): Promise<GroupSummary[]> {
    const result = await this.db.prepare(`SELECT g.id,g.conversation_id AS conversationId,g.name,g.description,g.image_url AS imageUrl,
      g.category,g.privacy,gm.role,(SELECT COUNT(*) FROM group_memberships x WHERE x.group_id=g.id AND x.status='active') AS memberCount,
      c.last_message_at AS lastMessageAt,g.created_at AS createdAt FROM groups g
      JOIN group_memberships gm ON gm.group_id=g.id AND gm.user_id=? AND gm.status='active'
      JOIN conversations c ON c.id=g.conversation_id WHERE g.status='active' AND (NOT EXISTS(SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active') OR EXISTS(SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active' AND w.status IN ('active','archived') AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active')))) ORDER BY COALESCE(c.last_message_at,g.updated_at) DESC`)
      .bind(userId,userId,userId,userId,userId).all<GroupSummary>();
    return result.results;
  }

  async get(groupId: string, userId: string) {
    const group = (await this.list(userId)).find((item) => item.id === groupId);
    if (!group) throw new NotFoundError("Group");
    const [members, history] = await Promise.all([
      this.db.prepare(`SELECT gm.user_id AS userId,u.display_name AS displayName,u.email,u.avatar_url AS avatarUrl,gm.role,gm.joined_at AS joinedAt
        FROM group_memberships gm JOIN user_profiles u ON u.id=gm.user_id
        WHERE gm.group_id=? AND gm.status='active' ORDER BY CASE gm.role WHEN 'owner' THEN 0 WHEN 'administrator' THEN 1 WHEN 'moderator' THEN 2 ELSE 3 END,u.display_name`)
        .bind(groupId).all<GroupMemberView>(),
      this.db.prepare(`SELECT action,target_user_id AS targetUserId,occurred_at AS occurredAt FROM group_history
        WHERE group_id=? ORDER BY occurred_at DESC LIMIT 30`).bind(groupId).all<Record<string, unknown>>(),
    ]);
    return { ...group, members: members.results, history: history.results };
  }

  async create(userId: string, input: CreateGroupInput, correlationId: string): Promise<GroupSummary> {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > 120) throw new ValidationError("O nome do grupo deve conter entre 1 e 120 caracteres");
    const description = input.description === undefined ? "" : typeof input.description === "string" ? input.description.trim() : "";
    if (description.length > 1000) throw new ValidationError("A descrição deve possuir até 1000 caracteres");
    const category = input.category === undefined ? "professional" : typeof input.category === "string" ? input.category.trim() : "";
    if (!category || category.length > 80) throw new ValidationError("Categoria de grupo inválida");
    if (input.imageUrl !== undefined && input.imageUrl !== null && typeof input.imageUrl !== "string") throw new ValidationError("Imagem do grupo inválida");
    const privacy = this.privacy(input.privacy);
    const id = crypto.randomUUID();
    const conversationId = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("INSERT INTO conversations (id,kind,direct_key,created_by,created_at,updated_at) VALUES (?,'group',?,?,?,?)").bind(conversationId, `group:${id}`, userId, now, now),
      this.db.prepare(`INSERT INTO groups (id,conversation_id,name,description,image_url,category,privacy,settings_json,owner_user_id,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`).bind(id, conversationId, name, description, input.imageUrl ?? null, category, privacy, JSON.stringify(input.settings ?? {}), userId, now, now),
      this.db.prepare("INSERT INTO group_memberships (id,group_id,user_id,role,status,joined_at) VALUES (?,?,?,'owner','active',?)").bind(crypto.randomUUID(), id, userId, now),
      this.db.prepare("INSERT INTO conversation_participants (conversation_id,user_id,joined_at) VALUES (?,?,?)").bind(conversationId, userId, now),
      this.history(id, userId, "group.created", null, { privacy }),
      this.audit(userId, "group.created", "group", id, correlationId),
    ]);
    return (await this.list(userId)).find((item) => item.id === id)!;
  }

  async update(groupId: string, userId: string, input: Partial<CreateGroupInput>, correlationId: string) {
    await this.assertIndependentGroup(groupId);
    await this.requireManager(groupId, userId);
    const current = await this.db.prepare("SELECT * FROM groups WHERE id=? AND status='active'").bind(groupId).first<Record<string, unknown>>();
    if (!current) throw new NotFoundError("Group");
    const name = input.name === undefined ? String(current.name) : typeof input.name === "string" ? input.name.trim() : "";
    const description = input.description === undefined ? String(current.description) : typeof input.description === "string" ? input.description.trim() : "";
    const category = input.category === undefined ? String(current.category) : typeof input.category === "string" ? input.category.trim() : "";
    if (!name || name.length > 120 || description.length > 1000 || !category || category.length > 80) throw new ValidationError("Dados do grupo inválidos");
    if (input.imageUrl !== undefined && input.imageUrl !== null && typeof input.imageUrl !== "string") throw new ValidationError("Imagem do grupo inválida");
    const privacy = input.privacy === undefined ? String(current.privacy) as GroupPrivacy : this.privacy(input.privacy);
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare(`UPDATE groups SET name=?,description=?,image_url=?,category=?,privacy=?,settings_json=?,version=version+1,updated_at=? WHERE id=?`)
        .bind(name, description, input.imageUrl === undefined ? current.image_url ?? null : input.imageUrl, category, privacy, input.settings === undefined ? current.settings_json : JSON.stringify(input.settings), now, groupId),
      this.history(groupId, userId, "group.updated", null, {}),
      this.audit(userId, "group.updated", "group", groupId, correlationId),
    ]);
    return this.get(groupId, userId);
  }

  async remove(groupId: string, userId: string, correlationId: string) {
    await this.assertIndependentGroup(groupId);
    await this.requireOwner(groupId, userId);
    const group = await this.db.prepare("SELECT conversation_id AS conversationId FROM groups WHERE id=? AND status='active'").bind(groupId).first<{ conversationId: string }>();
    if (!group) throw new NotFoundError("Group");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE groups SET status='deleted',deleted_at=?,updated_at=? WHERE id=?").bind(now, now, groupId),
      this.db.prepare("UPDATE conversations SET status='archived',updated_at=? WHERE id=?").bind(now, group.conversationId),
      this.history(groupId, userId, "group.deleted", null, {}),
      this.audit(userId, "group.deleted", "group", groupId, correlationId),
    ]);
    return { id: groupId, deleted: true as const };
  }

  async invite(groupId: string, userId: string, inviteeUserId: string, role: GroupRole, correlationId: string) {
    await this.assertIndependentGroup(groupId);
    await this.requireManager(groupId, userId);
    this.role(role, false);
    const user = await this.db.prepare("SELECT id FROM user_profiles WHERE id=? AND status='active'").bind(inviteeUserId).first();
    if (!user) throw new NotFoundError("User");
    const member = await this.db.prepare("SELECT status FROM group_memberships WHERE group_id=? AND user_id=?").bind(groupId, inviteeUserId).first<{ status: string }>();
    if (member?.status === "active") throw new ValidationError("O usuário já participa do grupo");
    await this.db.prepare("UPDATE group_invitations SET status='cancelled',responded_at=? WHERE group_id=? AND invitee_user_id=? AND status='pending'")
      .bind(new Date().toISOString(), groupId, inviteeUserId).run();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await this.db.batch([
      this.db.prepare(`INSERT INTO group_invitations (id,group_id,invitee_user_id,invited_by_user_id,role,status,expires_at,created_at)
        VALUES (?,?,?,?,?,'pending',?,?)`).bind(id, groupId, inviteeUserId, userId, role, expiresAt, now),
      this.history(groupId, userId, "group.invitation.created", inviteeUserId, { role }),
      this.audit(userId, "group.invitation.created", "group_invitation", id, correlationId),
    ]);
    return { id, groupId, inviteeUserId, role, status: "pending", expiresAt };
  }

  async invitations(userId: string) {
    const result = await this.db.prepare(`SELECT i.id,i.group_id AS groupId,g.name AS groupName,i.role,i.status,i.expires_at AS expiresAt,
      u.display_name AS invitedBy FROM group_invitations i JOIN groups g ON g.id=i.group_id
      JOIN user_profiles u ON u.id=i.invited_by_user_id WHERE i.invitee_user_id=? AND i.status='pending' AND i.expires_at>?
      ORDER BY i.created_at DESC`).bind(userId, new Date().toISOString()).all<Record<string, unknown>>();
    return result.results;
  }

  async respond(invitationId: string, userId: string, decision: "accepted" | "declined", correlationId: string) {
    const invitation = await this.db.prepare(`SELECT i.*,g.conversation_id AS conversationId FROM group_invitations i
      JOIN groups g ON g.id=i.group_id WHERE i.id=? AND i.invitee_user_id=? AND i.status='pending' AND i.expires_at>?`)
      .bind(invitationId, userId, new Date().toISOString()).first<Record<string, unknown>>();
    if (!invitation) throw new NotFoundError("Invitation");
    await this.assertIndependentGroup(String(invitation.group_id));
    const now = new Date().toISOString();
    const statements = [
      this.db.prepare("UPDATE group_invitations SET status=?,responded_at=? WHERE id=?").bind(decision, now, invitationId),
      this.history(String(invitation.group_id), userId, `group.invitation.${decision}`, userId, {}),
      this.audit(userId, `group.invitation.${decision}`, "group_invitation", invitationId, correlationId),
    ];
    if (decision === "accepted") statements.splice(1, 0,
      this.db.prepare(`INSERT INTO group_memberships (id,group_id,user_id,role,status,joined_at,left_at) VALUES (?,?,?,?, 'active',?,NULL)
        ON CONFLICT(group_id,user_id) DO UPDATE SET role=excluded.role,status='active',joined_at=excluded.joined_at,left_at=NULL`)
        .bind(crypto.randomUUID(), invitation.group_id, userId, invitation.role, now),
      this.db.prepare(`INSERT INTO conversation_participants (conversation_id,user_id,joined_at,archived_at) VALUES (?,?,?,NULL)
        ON CONFLICT(conversation_id,user_id) DO UPDATE SET joined_at=excluded.joined_at,archived_at=NULL`)
        .bind(invitation.conversationId, userId, now),
    );
    await this.db.batch(statements);
    return { id: invitationId, status: decision, groupId: invitation.group_id };
  }

  async cancelInvitation(invitationId: string, userId: string, correlationId: string) {
    const invitation = await this.db.prepare("SELECT id,group_id AS groupId,invitee_user_id AS inviteeUserId FROM group_invitations WHERE id=? AND status='pending'")
      .bind(invitationId).first<{ id: string; groupId: string; inviteeUserId: string }>();
    if (!invitation) throw new NotFoundError("Invitation");
    await this.assertIndependentGroup(invitation.groupId);
    await this.requireManager(invitation.groupId, userId);
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE group_invitations SET status='cancelled',responded_at=? WHERE id=?").bind(now, invitationId),
      this.history(invitation.groupId, userId, "group.invitation.cancelled", invitation.inviteeUserId, {}),
      this.audit(userId, "group.invitation.cancelled", "group_invitation", invitationId, correlationId),
    ]);
    return { id: invitationId, groupId: invitation.groupId, status: "cancelled" };
  }

  async changeRole(groupId: string, actorId: string, memberUserId: string, role: GroupRole, correlationId: string) {
    await this.assertIndependentGroup(groupId);
    await this.requireOwner(groupId, actorId);
    this.role(role, false);
    const member = await this.db.prepare("SELECT role FROM group_memberships WHERE group_id=? AND user_id=? AND status='active'").bind(groupId, memberUserId).first<{ role: string }>();
    if (!member || member.role === "owner") throw new ForbiddenError("O proprietário não pode ter o papel alterado");
    await this.db.batch([
      this.db.prepare("UPDATE group_memberships SET role=? WHERE group_id=? AND user_id=?").bind(role, groupId, memberUserId),
      this.history(groupId, actorId, "group.member.role_changed", memberUserId, { from: member.role, to: role }),
      this.audit(actorId, "group.member.role_changed", "group", groupId, correlationId),
    ]);
    return (await this.get(groupId, actorId)).members.find((item) => item.userId === memberUserId)!;
  }

  async removeMember(groupId: string, actorId: string, memberUserId: string, correlationId: string) {
    await this.assertIndependentGroup(groupId);
    const actorRole = await this.membershipRole(groupId, actorId);
    if (actorId !== memberUserId && actorRole !== "owner" && actorRole !== "administrator") throw new ForbiddenError();
    const target = await this.db.prepare(`SELECT gm.role,g.conversation_id AS conversationId FROM group_memberships gm
      JOIN groups g ON g.id=gm.group_id WHERE gm.group_id=? AND gm.user_id=? AND gm.status='active'`).bind(groupId, memberUserId).first<{ role: string; conversationId: string }>();
    if (!target) throw new NotFoundError("Group member");
    if (target.role === "owner") throw new ForbiddenError("Transfira a propriedade antes de remover o proprietário");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE group_memberships SET status='left',left_at=? WHERE group_id=? AND user_id=?").bind(now, groupId, memberUserId),
      this.db.prepare("UPDATE conversation_participants SET archived_at=? WHERE conversation_id=? AND user_id=?").bind(now, target.conversationId, memberUserId),
      this.history(groupId, actorId, actorId === memberUserId ? "group.member.left" : "group.member.removed", memberUserId, {}),
      this.audit(actorId, actorId === memberUserId ? "group.member.left" : "group.member.removed", "group", groupId, correlationId),
    ]);
    return { removed: true as const };
  }

  private async membershipRole(groupId: string, userId: string): Promise<GroupRole> {
    const row = await this.db.prepare(`SELECT gm.role FROM group_memberships gm JOIN groups g ON g.id=gm.group_id
      WHERE gm.group_id=? AND gm.user_id=? AND gm.status='active' AND g.status='active' AND (NOT EXISTS(SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active') OR EXISTS(SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active' AND w.status IN ('active','archived') AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))))`).bind(groupId,userId,userId,userId,userId,userId).first<{ role: GroupRole }>();
    if (!row) throw new ForbiddenError();
    return row.role;
  }
  private async requireManager(groupId: string, userId: string) { const role = await this.membershipRole(groupId, userId); if (role !== "owner" && role !== "administrator") throw new ForbiddenError(); }
  private async requireOwner(groupId: string, userId: string) { if (await this.membershipRole(groupId, userId) !== "owner") throw new ForbiddenError(); }
  private async assertIndependentGroup(groupId:string) { if(await this.db.prepare("SELECT 1 ok FROM project_resource_bindings WHERE resource_type='group' AND resource_id=? AND status='active'").bind(groupId).first())throw new ValidationError("Project-managed group must be changed through Project access management"); }
  private role(role: GroupRole, ownerAllowed: boolean) { if (!ROLES.has(role) || (!ownerAllowed && role === "owner")) throw new ValidationError("Papel de grupo inválido"); }
  private privacy(value?: GroupPrivacy): GroupPrivacy { const privacy = value ?? "private"; if (privacy !== "private" && privacy !== "restricted") throw new ValidationError("Privacidade inválida"); return privacy; }
  private history(groupId: string, actorId: string, action: string, targetUserId: string | null, context: Record<string, unknown>) {
    return this.db.prepare("INSERT INTO group_history (id,group_id,actor_user_id,action,target_user_id,context_json,occurred_at) VALUES (?,?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), groupId, actorId, action, targetUserId, JSON.stringify(context), new Date().toISOString());
  }
  private audit(actorId: string, action: string, resourceType: string, resourceId: string, correlationId: string) {
    return this.db.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      VALUES (?,?,?,?,?,'success',?,'connect-api','{}',?)`).bind(crypto.randomUUID(), actorId, action, resourceType, resourceId, correlationId, new Date().toISOString());
  }
}
