import type { CommunityCapability, CommunityInvitation, CommunityMembership, CommunityReport, CommunityReportCategory, CommunityReportStatus, CommunityRole } from "../domain/membership";

export interface MembershipRepository {
  summary(communityId: string, userId: string): Promise<{ membership: CommunityMembership | null; capabilities: CommunityCapability[]; counts: Record<string, number> }>;
  join(communityId: string, userId: string, correlationId: string): Promise<{ membership: CommunityMembership; communityName: string; ownerUserId: string; requested: boolean }>;
  leave(communityId: string, userId: string, correlationId: string): Promise<CommunityMembership>;
  list(communityId: string, userId: string, input: { status?: string; role?: string; query?: string; limit: number; cursor?: string }): Promise<{ items: CommunityMembership[]; nextCursor: string | null }>;
  invite(communityId: string, actorId: string, target: string, role: Exclude<CommunityRole, "owner">, expiresAt: string, correlationId: string): Promise<CommunityInvitation>;
  invitations(userId: string, communityId?: string): Promise<CommunityInvitation[]>;
  respondInvitation(inviteId: string, userId: string, decision: "accepted" | "declined", correlationId: string): Promise<CommunityInvitation>;
  cancelInvitation(inviteId: string, actorId: string, correlationId: string): Promise<CommunityInvitation>;
  moderate(communityId: string, membershipId: string, actorId: string, input: { action: "approve" | "reject" | "remove" | "suspend" | "ban" | "reactivate" | "change_role"; role?: CommunityRole; reason?: string }, correlationId: string): Promise<{ membership: CommunityMembership; communityName: string }>;
  report(communityId: string, reporterId: string, input: { targetType: "member" | "community" | "content"; targetId: string; category: CommunityReportCategory; description: string }, correlationId: string): Promise<CommunityReport>;
  reports(communityId: string, userId: string, status?: string): Promise<CommunityReport[]>;
  reviewReport(communityId: string, reportId: string, userId: string, input: { status: CommunityReportStatus; resolution: string }, correlationId: string): Promise<CommunityReport>;
}
