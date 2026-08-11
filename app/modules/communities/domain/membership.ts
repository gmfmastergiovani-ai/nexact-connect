export const COMMUNITY_MEMBERSHIP_STATUSES = ["invited", "pending", "active", "suspended", "banned", "left"] as const;
export const COMMUNITY_ROLES = ["owner", "administrator", "moderator", "member"] as const;
export const COMMUNITY_CAPABILITIES = [
  "community.view", "community.manage", "community.members.view", "community.invite",
  "community.members.approve", "community.members.remove", "community.roles.manage",
  "community.content.moderate", "community.members.suspend", "community.members.ban",
  "community.reports.review", "community.report.create",
  "community.channel.create", "community.channel.manage", "community.channel.view",
  "community.message.create", "community.discussion.create", "community.reply.create",
] as const;
export const COMMUNITY_REPORT_CATEGORIES = ["spam", "harassment", "impersonation", "inappropriate_content", "fraud", "other"] as const;
export const COMMUNITY_REPORT_STATUSES = ["open", "under_review", "resolved", "dismissed"] as const;

export type CommunityMembershipStatus = (typeof COMMUNITY_MEMBERSHIP_STATUSES)[number];
export type CommunityRole = (typeof COMMUNITY_ROLES)[number];
export type CommunityCapability = (typeof COMMUNITY_CAPABILITIES)[number];
export type CommunityReportCategory = (typeof COMMUNITY_REPORT_CATEGORIES)[number];
export type CommunityReportStatus = (typeof COMMUNITY_REPORT_STATUSES)[number];

export interface CommunityMembership {
  id: string;
  communityId: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  status: CommunityMembershipStatus;
  role: CommunityRole;
  joinedAt: string | null;
  invitedAt: string | null;
  invitedBy: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  suspendedAt: string | null;
  bannedAt: string | null;
  leftAt: string | null;
  moderationReason: string | null;
  version: number;
}

export interface CommunityInvitation {
  id: string;
  communityId: string;
  communityName: string;
  membershipId: string;
  inviteeUserId: string;
  invitedByUserId: string;
  role: Exclude<CommunityRole, "owner">;
  status: "pending" | "accepted" | "declined" | "cancelled" | "expired";
  expiresAt: string;
  createdAt: string;
}

export interface CommunityReport {
  id: string;
  communityId: string;
  reporterId: string;
  targetType: "member" | "community" | "content";
  targetId: string;
  category: CommunityReportCategory;
  description: string;
  status: CommunityReportStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  resolution: string | null;
}

const ROLE_CAPABILITIES: Readonly<Record<CommunityRole, ReadonlySet<CommunityCapability>>> = Object.freeze({
  owner: new Set(COMMUNITY_CAPABILITIES),
  administrator: new Set<CommunityCapability>([
    "community.view", "community.manage", "community.members.view", "community.invite",
    "community.members.approve", "community.members.remove", "community.roles.manage",
    "community.content.moderate", "community.members.suspend", "community.members.ban",
    "community.reports.review", "community.report.create",
    "community.channel.create", "community.channel.manage", "community.channel.view",
    "community.message.create", "community.discussion.create", "community.reply.create",
  ]),
  moderator: new Set<CommunityCapability>([
    "community.view", "community.members.view", "community.members.approve",
    "community.content.moderate", "community.members.suspend", "community.reports.review",
    "community.report.create", "community.channel.create", "community.channel.manage", "community.channel.view",
    "community.message.create", "community.discussion.create", "community.reply.create",
  ]),
  member: new Set<CommunityCapability>(["community.view", "community.members.view", "community.report.create", "community.channel.view", "community.message.create", "community.discussion.create", "community.reply.create"]),
});

const TRANSITIONS: Readonly<Record<CommunityMembershipStatus, ReadonlySet<CommunityMembershipStatus>>> = Object.freeze({
  invited: new Set<CommunityMembershipStatus>(["active", "left", "banned"]),
  pending: new Set<CommunityMembershipStatus>(["active", "left", "banned"]),
  active: new Set<CommunityMembershipStatus>(["suspended", "banned", "left"]),
  suspended: new Set<CommunityMembershipStatus>(["active", "banned", "left"]),
  banned: new Set<CommunityMembershipStatus>(),
  left: new Set<CommunityMembershipStatus>(["invited", "pending", "active", "banned"]),
});

export function capabilitiesFor(role: CommunityRole, status: CommunityMembershipStatus): CommunityCapability[] {
  if (status !== "active") return [];
  return [...ROLE_CAPABILITIES[role]];
}

export function hasCommunityCapability(membership: Pick<CommunityMembership, "role" | "status"> | null, capability: CommunityCapability): boolean {
  return membership?.status === "active" && ROLE_CAPABILITIES[membership.role].has(capability);
}

export function canTransitionMembership(from: CommunityMembershipStatus, to: CommunityMembershipStatus): boolean {
  return TRANSITIONS[from].has(to);
}

export function canManageTargetRole(actor: CommunityRole, target: CommunityRole, next?: CommunityRole): boolean {
  if (target === "owner" || next === "owner") return false;
  if (actor === "owner") return true;
  if (actor === "administrator") return target !== "administrator" && next !== "administrator";
  if (actor === "moderator") return target === "member" && next === undefined;
  return false;
}
