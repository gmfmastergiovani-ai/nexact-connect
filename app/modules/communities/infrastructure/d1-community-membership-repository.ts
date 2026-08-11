import { ForbiddenError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { MembershipRepository } from "../application/membership-ports";
import { capabilitiesFor, canManageTargetRole, canTransitionMembership, hasCommunityCapability, type CommunityCapability, type CommunityInvitation, type CommunityMembership, type CommunityMembershipStatus, type CommunityReport, type CommunityReportCategory, type CommunityReportStatus, type CommunityRole } from "../domain/membership";

type MembershipRow = Record<string, unknown>;
type CommunityRow = { id: string; name: string; ownerUserId: string; visibility: "private" | "restricted" | "public"; lifecycleStatus: string };

function membership(row: MembershipRow): CommunityMembership {
  return {
    id: String(row.id), communityId: String(row.communityId), userId: String(row.userId), displayName: String(row.displayName ?? "Participante"), avatarUrl: row.avatarUrl ? String(row.avatarUrl) : null,
    status: String(row.status) as CommunityMembershipStatus, role: String(row.role) as CommunityRole,
    joinedAt: row.joinedAt ? String(row.joinedAt) : null, invitedAt: row.invitedAt ? String(row.invitedAt) : null, invitedBy: row.invitedBy ? String(row.invitedBy) : null,
    approvedAt: row.approvedAt ? String(row.approvedAt) : null, approvedBy: row.approvedBy ? String(row.approvedBy) : null,
    suspendedAt: row.suspendedAt ? String(row.suspendedAt) : null, bannedAt: row.bannedAt ? String(row.bannedAt) : null, leftAt: row.leftAt ? String(row.leftAt) : null,
    moderationReason: row.moderationReason ? String(row.moderationReason) : null, version: Number(row.version),
  };
}

export class D1CommunityMembershipRepository implements MembershipRepository {
  constructor(private readonly db: D1Database) {}

  async summary(communityId: string, userId: string) {
    await this.requireVisibleCommunity(communityId, userId);
    const current = await this.membership(communityId, userId);
    const counts = await this.db.prepare(`SELECT COUNT(*) total,
      SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) active,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending,
      SUM(CASE WHEN status='suspended' THEN 1 ELSE 0 END) suspended,
      SUM(CASE WHEN status='banned' THEN 1 ELSE 0 END) banned FROM community_memberships WHERE community_id=?`).bind(communityId).first<Record<string, number>>();
    return { membership: current, capabilities: capabilitiesFor(current?.role ?? "member", current?.status ?? "left"), counts: { total: Number(counts?.total ?? 0), active: Number(counts?.active ?? 0), pending: Number(counts?.pending ?? 0), suspended: Number(counts?.suspended ?? 0), banned: Number(counts?.banned ?? 0) } };
  }

  async join(communityId: string, userId: string, correlationId: string) {
    const community = await this.community(communityId);
    const current = await this.membership(communityId, userId);
    if (current?.status === "banned" || current?.status === "suspended") throw new ForbiddenError("Membership is blocked by community policy");
    if (community.visibility === "private") throw new NotFoundError("Community");
    const next: CommunityMembershipStatus = community.visibility === "public" ? "active" : "pending";
    if (current?.status === next || current?.status === "active") return { membership: current, communityName: community.name, ownerUserId: community.ownerUserId, requested: current.status === "pending" };
    if (current && !canTransitionMembership(current.status, next)) throw new ForbiddenError("Membership transition is not allowed");
    const now = new Date().toISOString(), memberId = current?.id ?? crypto.randomUUID();
    await this.db.batch([
      this.db.prepare(`INSERT INTO community_memberships (id,community_id,user_id,status,role,joined_at,approved_at,approved_by,left_at,moderation_reason,version,created_at,updated_at)
        VALUES (?,?,?,?,'member',?,?,?,NULL,NULL,1,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET status=excluded.status,role='member',joined_at=excluded.joined_at,approved_at=excluded.approved_at,approved_by=excluded.approved_by,left_at=NULL,moderation_reason=NULL,version=community_memberships.version+1,updated_at=excluded.updated_at`)
        .bind(memberId, communityId, userId, next, next === "active" ? now : null, next === "active" ? now : null, next === "active" ? userId : null, now, now),
      this.history(communityId, userId, userId, next === "active" ? "community.member.joined" : "community.join.requested", null, current ? { status: current.status, role: current.role } : {}, { status: next, role: "member" }),
      this.audit(userId, next === "active" ? "community.member.joined" : "community.join.requested", "community_membership", memberId, correlationId, { communityId }),
    ]);
    return { membership: (await this.membership(communityId, userId))!, communityName: community.name, ownerUserId: community.ownerUserId, requested: next === "pending" };
  }

  async leave(communityId: string, userId: string, correlationId: string) {
    const current = await this.membership(communityId, userId);
    if (!current) throw new NotFoundError("Membership");
    if (current.role === "owner") throw new ForbiddenError("The owner cannot leave without an explicit ownership transfer");
    if (!canTransitionMembership(current.status, "left")) return current.status === "left" ? current : Promise.reject(new ForbiddenError("Membership transition is not allowed"));
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE community_memberships SET status='left',left_at=?,version=version+1,updated_at=? WHERE id=? AND user_id=?").bind(now, now, current.id, userId),
      this.history(communityId, userId, userId, "community.member.left", null, { status: current.status, role: current.role }, { status: "left", role: current.role }),
      this.audit(userId, "community.member.left", "community_membership", current.id, correlationId, { communityId }),
    ]);
    return (await this.membershipById(current.id))!;
  }

  async list(communityId: string, userId: string, input: { status?: string; role?: string; query?: string; limit: number; cursor?: string }) {
    await this.requireCapability(communityId, userId, "community.members.view");
    const viewer = (await this.membership(communityId, userId))!;
    const privileged = hasCommunityCapability(viewer, "community.members.approve") || hasCommunityCapability(viewer, "community.members.suspend");
    const where = ["m.community_id=?"], values: unknown[] = [communityId];
    if (!privileged) where.push("m.status='active'");
    if (input.status) { if (!privileged && input.status !== "active") throw new ForbiddenError(); where.push("m.status=?"); values.push(input.status); }
    if (input.role) { where.push("m.role=?"); values.push(input.role); }
    if (input.query) { where.push("lower(u.display_name) LIKE lower(?)"); values.push(`%${input.query}%`); }
    const offset = input.cursor && /^\d+$/.test(input.cursor) ? Number(input.cursor) : 0;
    values.push(input.limit + 1, offset);
    const rows = await this.db.prepare(`SELECT m.id,m.community_id communityId,m.user_id userId,u.display_name displayName,u.avatar_url avatarUrl,m.status,m.role,m.joined_at joinedAt,m.invited_at invitedAt,m.invited_by invitedBy,m.approved_at approvedAt,m.approved_by approvedBy,m.suspended_at suspendedAt,m.banned_at bannedAt,m.left_at leftAt,m.moderation_reason moderationReason,m.version
      FROM community_memberships m JOIN user_profiles u ON u.id=m.user_id WHERE ${where.join(" AND ")} ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'administrator' THEN 1 WHEN 'moderator' THEN 2 ELSE 3 END,u.display_name,m.id LIMIT ? OFFSET ?`).bind(...values).all<MembershipRow>();
    const items = rows.results.slice(0, input.limit).map(membership);
    return { items, nextCursor: rows.results.length > input.limit ? String(offset + input.limit) : null };
  }

  async invite(communityId: string, actorId: string, target: string, role: Exclude<CommunityRole, "owner">, expiresAt: string, correlationId: string) {
    await this.requireCapability(communityId, actorId, "community.invite");
    const actor = (await this.membership(communityId, actorId))!;
    if (actor.role === "administrator" && role === "administrator") throw new ForbiddenError("Only the owner can grant administrator role");
    const user = await this.db.prepare("SELECT id FROM user_profiles WHERE (id=? OR lower(email)=lower(?)) AND status='active'").bind(target, target).first<{ id: string }>();
    if (!user) throw new NotFoundError("User");
    const current = await this.membership(communityId, user.id);
    if (current?.role === "owner" || current?.status === "banned") throw new ForbiddenError("This identity cannot be invited");
    if (current?.status === "active") throw new ValidationError("The user already participates in this community");
    const existing = await this.db.prepare(`SELECT i.id FROM community_invitations i WHERE i.community_id=? AND i.invitee_user_id=? AND i.status='pending' AND i.expires_at>? ORDER BY i.created_at DESC LIMIT 1`).bind(communityId, user.id, new Date().toISOString()).first<{ id: string }>();
    if (existing) return (await this.invitation(existing.id))!;
    const now = new Date().toISOString(), membershipId = current?.id ?? crypto.randomUUID(), invitationId = crypto.randomUUID();
    await this.db.batch([
      this.db.prepare(`INSERT INTO community_memberships (id,community_id,user_id,status,role,invited_at,invited_by,version,created_at,updated_at) VALUES (?,?,?,'invited',?,?,?,1,?,?)
        ON CONFLICT(community_id,user_id) DO UPDATE SET status='invited',role=excluded.role,invited_at=excluded.invited_at,invited_by=excluded.invited_by,left_at=NULL,moderation_reason=NULL,version=community_memberships.version+1,updated_at=excluded.updated_at`).bind(membershipId, communityId, user.id, role, now, actorId, now, now),
      this.db.prepare("UPDATE community_invitations SET status='cancelled',cancelled_at=? WHERE community_id=? AND invitee_user_id=? AND status='pending'").bind(now, communityId, user.id),
      this.db.prepare("INSERT INTO community_invitations (id,community_id,membership_id,invitee_user_id,invited_by_user_id,role,status,expires_at,created_at) VALUES (?,?,?,?,?,?,'pending',?,?)").bind(invitationId, communityId, membershipId, user.id, actorId, role, expiresAt, now),
      this.history(communityId, actorId, user.id, "community.invitation.created", null, current ? { status: current.status, role: current.role } : {}, { status: "invited", role }),
      this.audit(actorId, "community.invitation.created", "community_invitation", invitationId, correlationId, { communityId, targetUserId: user.id, role }),
    ]);
    return (await this.invitation(invitationId))!;
  }

  async invitations(userId: string, communityId?: string) {
    if (communityId) await this.requireCapability(communityId, userId, "community.invite");
    const now = new Date().toISOString();
    await this.db.prepare("UPDATE community_invitations SET status='expired',responded_at=? WHERE status='pending' AND expires_at<=?").bind(now, now).run();
    const query = communityId
      ? "SELECT i.id,i.community_id communityId,c.name communityName,i.membership_id membershipId,i.invitee_user_id inviteeUserId,i.invited_by_user_id invitedByUserId,i.role,i.status,i.expires_at expiresAt,i.created_at createdAt FROM community_invitations i JOIN communities c ON c.id=i.community_id WHERE i.community_id=? ORDER BY i.created_at DESC LIMIT 100"
      : "SELECT i.id,i.community_id communityId,c.name communityName,i.membership_id membershipId,i.invitee_user_id inviteeUserId,i.invited_by_user_id invitedByUserId,i.role,i.status,i.expires_at expiresAt,i.created_at createdAt FROM community_invitations i JOIN communities c ON c.id=i.community_id WHERE i.invitee_user_id=? AND i.status='pending' AND i.expires_at>? AND c.lifecycle_status='active' ORDER BY i.created_at DESC LIMIT 100";
    const rows = communityId ? await this.db.prepare(query).bind(communityId).all<CommunityInvitation>() : await this.db.prepare(query).bind(userId, now).all<CommunityInvitation>();
    return rows.results;
  }

  async respondInvitation(inviteId: string, userId: string, decision: "accepted" | "declined", correlationId: string) {
    const invitation = await this.invitation(inviteId);
    if (!invitation || invitation.inviteeUserId !== userId) throw new NotFoundError("Invitation");
    if (invitation.status === decision) return invitation;
    if (invitation.status !== "pending") throw new NotFoundError("Invitation");
    if (invitation.expiresAt <= new Date().toISOString()) {
      await this.db.prepare("UPDATE community_invitations SET status='expired',responded_at=? WHERE id=? AND status='pending'").bind(new Date().toISOString(), inviteId).run();
      throw new ValidationError("Invitation has expired");
    }
    const current = await this.membershipById(invitation.membershipId);
    if (!current || current.status === "banned") throw new ForbiddenError("Invitation cannot override a community ban");
    if (current.status === "active" && decision === "accepted") return { ...invitation, status: "accepted" as const };
    const next: CommunityMembershipStatus = decision === "accepted" ? "active" : "left";
    if (!canTransitionMembership(current.status, next)) throw new ForbiddenError("Membership transition is not allowed");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE community_invitations SET status=?,responded_at=? WHERE id=? AND invitee_user_id=? AND status='pending'").bind(decision, now, inviteId, userId),
      this.db.prepare(`UPDATE community_memberships SET status=?,joined_at=?,approved_at=?,approved_by=?,left_at=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND status='invited'`).bind(next, decision === "accepted" ? now : null, decision === "accepted" ? now : null, decision === "accepted" ? userId : null, decision === "declined" ? now : null, now, invitation.membershipId, userId),
      this.history(invitation.communityId, userId, userId, `community.invitation.${decision}`, null, { status: current.status, role: current.role }, { status: next, role: current.role }),
      this.audit(userId, `community.invitation.${decision}`, "community_invitation", inviteId, correlationId, { communityId: invitation.communityId }),
    ]);
    return { ...invitation, status: decision } as CommunityInvitation;
  }

  async cancelInvitation(inviteId: string, actorId: string, correlationId: string) {
    const invitation = await this.invitation(inviteId);
    if (!invitation || invitation.status !== "pending") throw new NotFoundError("Invitation");
    await this.requireCapability(invitation.communityId, actorId, "community.invite");
    const current = await this.membershipById(invitation.membershipId), now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE community_invitations SET status='cancelled',cancelled_at=? WHERE id=? AND status='pending'").bind(now, inviteId),
      this.db.prepare("UPDATE community_memberships SET status='left',left_at=?,version=version+1,updated_at=? WHERE id=? AND status='invited'").bind(now, now, invitation.membershipId),
      this.history(invitation.communityId, actorId, invitation.inviteeUserId, "community.invitation.cancelled", null, current ? { status: current.status, role: current.role } : {}, { status: "left", role: invitation.role }),
      this.audit(actorId, "community.invitation.cancelled", "community_invitation", inviteId, correlationId, { communityId: invitation.communityId }),
    ]);
    return { ...invitation, status: "cancelled" as const };
  }

  async moderate(communityId: string, membershipId: string, actorId: string, input: { action: "approve" | "reject" | "remove" | "suspend" | "ban" | "reactivate" | "change_role"; role?: CommunityRole; reason?: string }, correlationId: string) {
    const target = await this.membershipById(membershipId);
    if (!target || target.communityId !== communityId) throw new NotFoundError("Membership");
    const required: Record<typeof input.action, CommunityCapability> = { approve: "community.members.approve", reject: "community.members.approve", remove: "community.members.remove", suspend: "community.members.suspend", ban: "community.members.ban", reactivate: "community.members.suspend", change_role: "community.roles.manage" };
    const actor = await this.requireCapability(communityId, actorId, required[input.action]);
    if (target.userId === actorId) throw new ForbiddenError("Administrative actions cannot target the actor's own membership");
    if (!canManageTargetRole(actor.role, target.role, input.action === "change_role" ? input.role : undefined)) throw new ForbiddenError("Target role is protected");
    const transitions = { approve: "active", reject: "left", remove: "left", suspend: "suspended", ban: "banned", reactivate: "active" } as const;
    const nextStatus = input.action === "change_role" ? target.status : transitions[input.action];
    if (input.action === "approve" && target.status === "active") return { membership: target, communityName: (await this.community(communityId)).name };
    if (input.action === "approve" && target.status !== "pending") throw new ValidationError("Only pending memberships can be approved");
    if (input.action === "reject" && target.status !== "pending") throw new ValidationError("Only pending memberships can be rejected");
    if (input.action === "reactivate" && target.status !== "suspended") throw new ValidationError("Only suspended memberships can be reactivated");
    if (input.action !== "change_role" && !canTransitionMembership(target.status, nextStatus)) throw new ForbiddenError("Membership transition is not allowed");
    if (input.action === "change_role" && target.status !== "active") throw new ForbiddenError("Only active memberships can change role");
    const nextRole = input.action === "change_role" ? input.role! : target.role, now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare(`UPDATE community_memberships SET status=?,role=?,joined_at=CASE WHEN ?='approve' THEN COALESCE(joined_at,?) ELSE joined_at END,approved_at=CASE WHEN ?='approve' THEN ? ELSE approved_at END,approved_by=CASE WHEN ?='approve' THEN ? ELSE approved_by END,suspended_at=CASE WHEN ?='suspend' THEN ? WHEN ?='reactivate' THEN NULL ELSE suspended_at END,banned_at=CASE WHEN ?='ban' THEN ? ELSE banned_at END,left_at=CASE WHEN ? IN ('reject','remove') THEN ? WHEN ? IN ('approve','reactivate') THEN NULL ELSE left_at END,moderation_reason=?,version=version+1,updated_at=? WHERE id=? AND community_id=?`)
        .bind(nextStatus, nextRole, input.action, now, input.action, now, input.action, actorId, input.action, now, input.action, input.action, now, input.action, now, input.action, input.reason ?? null, now, membershipId, communityId),
      this.history(communityId, actorId, target.userId, `community.member.${input.action}`, input.reason ?? null, { status: target.status, role: target.role }, { status: nextStatus, role: nextRole }),
      this.audit(actorId, `community.member.${input.action}`, "community_membership", membershipId, correlationId, { communityId, targetUserId: target.userId, reason: input.reason ?? null, role: input.role ?? null }),
    ]);
    return { membership: (await this.membershipById(membershipId))!, communityName: (await this.community(communityId)).name };
  }

  async report(communityId: string, reporterId: string, input: { targetType: "member" | "community" | "content"; targetId: string; category: CommunityReportCategory; description: string }, correlationId: string) {
    await this.requireCapability(communityId, reporterId, "community.report.create");
    if (input.targetType === "member") {
      const target = await this.membershipById(input.targetId);
      if (!target || target.communityId !== communityId) throw new NotFoundError("Report target");
    } else if (input.targetType === "community" && input.targetId !== communityId) throw new NotFoundError("Report target");
    if (input.targetType === "content") {
      const target = await this.db.prepare(`SELECT communityId FROM (
        SELECT ch.community_id communityId,m.id targetId FROM messages m JOIN community_channels ch ON ch.conversation_id=m.conversation_id WHERE m.deleted_at IS NULL
        UNION ALL SELECT d.community_id,d.id FROM community_discussions d WHERE d.deleted_at IS NULL
        UNION ALL SELECT d.community_id,r.id FROM community_discussion_replies r JOIN community_discussions d ON d.id=r.discussion_id WHERE r.deleted_at IS NULL
      ) WHERE targetId=? AND communityId=? LIMIT 1`).bind(input.targetId,communityId).first();
      if (!target) throw new NotFoundError("Report target");
    }
    const duplicate = await this.db.prepare("SELECT * FROM community_reports WHERE community_id=? AND reporter_id=? AND target_type=? AND target_id=? AND category=? AND status IN ('open','under_review') AND created_at>? LIMIT 1").bind(communityId, reporterId, input.targetType, input.targetId, input.category, new Date(Date.now() - 86_400_000).toISOString()).first<Record<string, unknown>>();
    if (duplicate) return this.toReport(duplicate);
    const report: CommunityReport = { id: crypto.randomUUID(), communityId, reporterId, ...input, status: "open", createdAt: new Date().toISOString(), reviewedAt: null, reviewedBy: null, resolution: null };
    await this.db.batch([
      this.db.prepare("INSERT INTO community_reports (id,community_id,reporter_id,target_type,target_id,category,description,status,created_at) VALUES (?,?,?,?,?,?,?,'open',?)").bind(report.id, communityId, reporterId, input.targetType, input.targetId, input.category, input.description, report.createdAt),
      this.history(communityId, reporterId, input.targetType === "member" ? input.targetId : null, "community.report.created", input.description || null, {}, { reportId: report.id, category: input.category }),
      this.audit(reporterId, "community.report.created", "community_report", report.id, correlationId, { communityId, targetType: input.targetType, targetId: input.targetId, category: input.category }),
    ]);
    return report;
  }

  async reports(communityId: string, userId: string, status?: string) {
    await this.requireCapability(communityId, userId, "community.reports.review");
    const sql = `SELECT id,community_id communityId,reporter_id reporterId,target_type targetType,target_id targetId,category,description,status,created_at createdAt,reviewed_at reviewedAt,reviewed_by reviewedBy,resolution FROM community_reports WHERE community_id=?${status ? " AND status=?" : ""} ORDER BY created_at DESC LIMIT 100`;
    const rows = status ? await this.db.prepare(sql).bind(communityId, status).all<Record<string, unknown>>() : await this.db.prepare(sql).bind(communityId).all<Record<string, unknown>>();
    return rows.results.map(row => this.toReport(row));
  }

  async reviewReport(communityId: string, reportId: string, userId: string, input: { status: CommunityReportStatus; resolution: string }, correlationId: string) {
    await this.requireCapability(communityId, userId, "community.reports.review");
    const current = await this.db.prepare("SELECT * FROM community_reports WHERE id=? AND community_id=?").bind(reportId, communityId).first<Record<string, unknown>>();
    if (!current) throw new NotFoundError("Report");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE community_reports SET status=?,reviewed_at=?,reviewed_by=?,resolution=? WHERE id=? AND community_id=?").bind(input.status, now, userId, input.resolution, reportId, communityId),
      this.history(communityId, userId, null, "community.report.reviewed", input.resolution || null, { status: current.status }, { status: input.status, reportId }),
      this.audit(userId, "community.report.reviewed", "community_report", reportId, correlationId, { communityId, status: input.status }),
    ]);
    return this.toReport((await this.db.prepare("SELECT * FROM community_reports WHERE id=?").bind(reportId).first<Record<string, unknown>>())!);
  }

  private async community(id: string): Promise<CommunityRow> {
    const row = await this.db.prepare("SELECT id,name,owner_user_id ownerUserId,visibility,lifecycle_status lifecycleStatus FROM communities WHERE id=? AND lifecycle_status='active'").bind(id).first<CommunityRow>();
    if (!row) throw new NotFoundError("Community");
    return row;
  }
  private async requireVisibleCommunity(id: string, userId: string) {
    const row = await this.db.prepare(`SELECT c.id FROM communities c LEFT JOIN community_memberships m ON m.community_id=c.id AND m.user_id=?
      WHERE c.id=? AND c.lifecycle_status='active' AND COALESCE(m.status,'none')<>'banned' AND (c.visibility IN ('public','restricted') OR m.status='active')`).bind(userId, id).first();
    if (!row) throw new NotFoundError("Community");
  }
  private async membership(communityId: string, userId: string) {
    const row = await this.db.prepare(`SELECT m.id,m.community_id communityId,m.user_id userId,u.display_name displayName,u.avatar_url avatarUrl,m.status,m.role,m.joined_at joinedAt,m.invited_at invitedAt,m.invited_by invitedBy,m.approved_at approvedAt,m.approved_by approvedBy,m.suspended_at suspendedAt,m.banned_at bannedAt,m.left_at leftAt,m.moderation_reason moderationReason,m.version FROM community_memberships m JOIN user_profiles u ON u.id=m.user_id WHERE m.community_id=? AND m.user_id=?`).bind(communityId, userId).first<MembershipRow>();
    return row ? membership(row) : null;
  }
  private async membershipById(id: string) {
    const row = await this.db.prepare(`SELECT m.id,m.community_id communityId,m.user_id userId,u.display_name displayName,u.avatar_url avatarUrl,m.status,m.role,m.joined_at joinedAt,m.invited_at invitedAt,m.invited_by invitedBy,m.approved_at approvedAt,m.approved_by approvedBy,m.suspended_at suspendedAt,m.banned_at bannedAt,m.left_at leftAt,m.moderation_reason moderationReason,m.version FROM community_memberships m JOIN user_profiles u ON u.id=m.user_id WHERE m.id=?`).bind(id).first<MembershipRow>();
    return row ? membership(row) : null;
  }
  private async requireCapability(communityId: string, userId: string, capability: CommunityCapability) {
    await this.community(communityId);
    const current = await this.membership(communityId, userId);
    if (!hasCommunityCapability(current, capability)) throw new NotFoundError("Community");
    return current!;
  }
  private async invitation(id: string) {
    return this.db.prepare(`SELECT i.id,i.community_id communityId,c.name communityName,i.membership_id membershipId,i.invitee_user_id inviteeUserId,i.invited_by_user_id invitedByUserId,i.role,i.status,i.expires_at expiresAt,i.created_at createdAt FROM community_invitations i JOIN communities c ON c.id=i.community_id WHERE i.id=?`).bind(id).first<CommunityInvitation>();
  }
  private toReport(row: Record<string, unknown>): CommunityReport {
    return { id: String(row.id), communityId: String(row.communityId ?? row.community_id), reporterId: String(row.reporterId ?? row.reporter_id), targetType: String(row.targetType ?? row.target_type) as CommunityReport["targetType"], targetId: String(row.targetId ?? row.target_id), category: String(row.category) as CommunityReportCategory, description: String(row.description ?? ""), status: String(row.status) as CommunityReportStatus, createdAt: String(row.createdAt ?? row.created_at), reviewedAt: row.reviewedAt ?? row.reviewed_at ? String(row.reviewedAt ?? row.reviewed_at) : null, reviewedBy: row.reviewedBy ?? row.reviewed_by ? String(row.reviewedBy ?? row.reviewed_by) : null, resolution: row.resolution ? String(row.resolution) : null };
  }
  private history(communityId: string, actorId: string, targetUserId: string | null, action: string, reason: string | null, previous: Record<string, unknown>, next: Record<string, unknown>) {
    return this.db.prepare("INSERT INTO community_moderation_history (id,community_id,actor_user_id,target_user_id,action,reason,previous_state_json,next_state_json,occurred_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), communityId, actorId, targetUserId, action, reason, JSON.stringify(previous), JSON.stringify(next), new Date().toISOString());
  }
  private audit(actorId: string, action: string, resourceType: string, resourceId: string, correlationId: string, context: Record<string, unknown>) {
    return this.db.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,?,?,'success',?,'connect-api',?,?)").bind(crypto.randomUUID(), actorId, action, resourceType, resourceId, correlationId, JSON.stringify(context), new Date().toISOString());
  }
}
