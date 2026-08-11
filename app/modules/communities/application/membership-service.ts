import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";
import { COMMUNITY_REPORT_CATEGORIES, COMMUNITY_REPORT_STATUSES, COMMUNITY_ROLES, type CommunityReportCategory, type CommunityReportStatus, type CommunityRole } from "../domain/membership";
import type { MembershipRepository } from "./membership-ports";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SAFE_TEXT = /<\/?(?:script|iframe|object|embed|svg|math)|javascript:|data:text\/html/i;

function id(value: string, resource: string) { if (!UUID.test(value)) throw new NotFoundError(resource); return value; }
function text(value: unknown, field: string, max: number, required = false) {
  const normalized = typeof value === "string" ? value.normalize("NFKC").replace(/\s+/g, " ").trim() : "";
  if ((required && !normalized) || normalized.length > max || SAFE_TEXT.test(normalized)) throw new ValidationError(`${field} is invalid`);
  return normalized;
}

export class MembershipService {
  constructor(private readonly repository: MembershipRepository, private readonly events?: EventPublisherPort) {}
  summary = (communityId: string, userId: string) => this.repository.summary(id(communityId, "Community"), userId);
  list(communityId: string, userId: string, input: { status?: string; role?: string; query?: string; limit?: number; cursor?: string }) {
    const limit = input.limit ?? 24;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ValidationError("limit must be between 1 and 50");
    if (input.status && !["invited", "pending", "active", "suspended", "banned", "left"].includes(input.status)) throw new ValidationError("Invalid membership status");
    if (input.role && !COMMUNITY_ROLES.includes(input.role as CommunityRole)) throw new ValidationError("Invalid community role");
    return this.repository.list(id(communityId, "Community"), userId, { ...input, query: input.query ? text(input.query, "query", 80) : undefined, limit });
  }
  async join(communityId: string, userId: string, correlationId: string) {
    const result = await this.repository.join(id(communityId, "Community"), userId, correlationId);
    const type = result.requested ? "CommunityJoinRequested" : "CommunityMemberJoined";
    await this.events?.publish(event({ id: `${type}:${result.membership.id}:${result.membership.version}`, type, aggregateId: result.membership.id, actorUserId: userId, targetUserId: result.requested ? result.ownerUserId : userId, correlationId, contextType: "community", contextId: communityId }));
    return result.membership;
  }
  async leave(communityId: string, userId: string, correlationId: string) {
    const membership = await this.repository.leave(id(communityId, "Community"), userId, correlationId);
    await this.events?.publish(event({ id: `CommunityMemberRemoved:${membership.id}:${membership.version}`, type: "CommunityMemberRemoved", aggregateId: membership.id, actorUserId: userId, correlationId, contextType: "community", contextId: communityId }));
    return membership;
  }
  async invite(communityId: string, actorId: string, raw: Record<string, unknown>, correlationId: string) {
    const target = text(raw.target, "target", 254, true);
    const role = raw.role as CommunityRole ?? "member";
    if (!COMMUNITY_ROLES.includes(role) || role === "owner") throw new ValidationError("Invitation role is invalid");
    const days = Number(raw.expiresInDays ?? 7);
    if (!Number.isInteger(days) || days < 1 || days > 30) throw new ValidationError("Invitation expiry must be between 1 and 30 days");
    const invitation = await this.repository.invite(id(communityId, "Community"), actorId, target, role, new Date(Date.now() + days * 86_400_000).toISOString(), correlationId);
    await this.events?.publish(event({ id: `CommunityInviteCreated:${invitation.id}`, type: "CommunityInviteCreated", aggregateId: invitation.id, actorUserId: actorId, targetUserId: invitation.inviteeUserId, correlationId, contextType: "community", contextId: communityId }));
    return invitation;
  }
  invitations = (userId: string, communityId?: string) => this.repository.invitations(userId, communityId ? id(communityId, "Community") : undefined);
  async respondInvitation(inviteId: string, userId: string, decision: "accepted" | "declined", correlationId: string) {
    if (decision !== "accepted" && decision !== "declined") throw new ValidationError("Invalid invitation decision");
    const invitation = await this.repository.respondInvitation(id(inviteId, "Invitation"), userId, decision, correlationId);
    if (decision === "accepted") await this.events?.publish(event({ id: `CommunityInviteAccepted:${invitation.id}`, type: "CommunityInviteAccepted", aggregateId: invitation.membershipId, actorUserId: userId, targetUserId: invitation.invitedByUserId, correlationId, contextType: "community", contextId: invitation.communityId }));
    return invitation;
  }
  cancelInvitation = (inviteId: string, actorId: string, correlationId: string) => this.repository.cancelInvitation(id(inviteId, "Invitation"), actorId, correlationId);
  async moderate(communityId: string, membershipId: string, actorId: string, raw: Record<string, unknown>, correlationId: string) {
    const action = raw.action as "approve" | "reject" | "remove" | "suspend" | "ban" | "reactivate" | "change_role";
    if (!["approve", "reject", "remove", "suspend", "ban", "reactivate", "change_role"].includes(action)) throw new ValidationError("Invalid moderation action");
    const role = raw.role as CommunityRole | undefined;
    if (action === "change_role" && (!role || !COMMUNITY_ROLES.includes(role))) throw new ValidationError("Invalid community role");
    const reason = raw.reason === undefined ? undefined : text(raw.reason, "reason", 500, ["remove", "suspend", "ban"].includes(action));
    if (["remove", "suspend", "ban"].includes(action) && !reason) throw new ValidationError("A moderation reason is required");
    const result = await this.repository.moderate(id(communityId, "Community"), id(membershipId, "Membership"), actorId, { action, role, reason }, correlationId);
    const types = { approve: "CommunityMemberJoined", reject: "CommunityMemberRemoved", remove: "CommunityMemberRemoved", suspend: "CommunityMemberSuspended", ban: "CommunityMemberBanned", reactivate: "CommunityMemberJoined", change_role: "CommunityRoleChanged" } as const;
    await this.events?.publish(event({ id: `${types[action]}:${result.membership.id}:${result.membership.version}`, type: types[action], aggregateId: result.membership.id, actorUserId: actorId, targetUserId: result.membership.userId, correlationId, contextType: "community", contextId: communityId, metadata: role ? { role } : undefined }));
    return result.membership;
  }
  async report(communityId: string, reporterId: string, raw: Record<string, unknown>, correlationId: string) {
    const targetType = raw.targetType as "member" | "community" | "content";
    if (!["member", "community", "content"].includes(targetType)) throw new ValidationError("Invalid report target");
    const targetId = text(raw.targetId, "targetId", 100, true);
    const category = raw.category as CommunityReportCategory;
    if (!COMMUNITY_REPORT_CATEGORIES.includes(category)) throw new ValidationError("Invalid report category");
    const report = await this.repository.report(id(communityId, "Community"), reporterId, { targetType, targetId, category, description: text(raw.description, "description", 1_000) }, correlationId);
    await this.events?.publish(event({ id: `CommunityReportCreated:${report.id}`, type: "CommunityReportCreated", aggregateId: report.id, actorUserId: reporterId, correlationId, contextType: "community", contextId: communityId }));
    return report;
  }
  reports = (communityId: string, userId: string, status?: string) => {
    if (status && !COMMUNITY_REPORT_STATUSES.includes(status as CommunityReportStatus)) throw new ValidationError("Invalid report status");
    return this.repository.reports(id(communityId, "Community"), userId, status);
  };
  reviewReport(communityId: string, reportId: string, userId: string, raw: Record<string, unknown>, correlationId: string) {
    const status = raw.status as CommunityReportStatus;
    if (!COMMUNITY_REPORT_STATUSES.includes(status) || status === "open") throw new ValidationError("Invalid review status");
    return this.repository.reviewReport(id(communityId, "Community"), id(reportId, "Report"), userId, { status, resolution: text(raw.resolution, "resolution", 1_000, status === "resolved") }, correlationId);
  }
}
