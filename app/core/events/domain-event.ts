export type DomainEventType =
  | "MessageCreated"
  | "GroupCreated"
  | "GroupInviteCreated"
  | "GroupMemberAdded"
  | "GroupRoleChanged"
  | "GroupMemberRemoved"
  | "FileShared"
  | "FileRemoved"
  | "AccessGranted"
  | "AccessChanged"
  | "AccessRevoked"
  | "CommunityJoinRequested"
  | "CommunityMemberJoined"
  | "CommunityInviteCreated"
  | "CommunityInviteAccepted"
  | "CommunityMemberRemoved"
  | "CommunityMemberSuspended"
  | "CommunityMemberBanned"
  | "CommunityRoleChanged"
  | "CommunityReportCreated"
  | "CommunityReplyCreated"
  | "CommunityMentioned"
  | "CommunityContentModerated"
  | "ProjectCreated"
  | "ProjectUpdated"
  | "ProjectStatusChanged"
  | "ProjectArchived"
  | "TechnicalItemCreated"
  | "TechnicalItemAssigned"
  | "TechnicalItemStatusChanged"
  | "TechnicalItemCancelled"
  | "TechnicalResponseCreated"
  | "TechnicalResponseUpdated"
  | "TechnicalMentioned"
  | "TechnicalItemResolved"
  | "TechnicalItemReopened"
  | "ReviewRequested"
  | "ReviewCycleStarted"
  | "ReviewChangesRequested"
  | "ReviewResponded"
  | "ReviewCompleted"
  | "ReviewReopened"
  | "ReviewCancelled"
  | "TechnicalDecisionApproved"
  | "TechnicalDecisionApprovedWithComments"
  | "TechnicalDecisionRejected"
  | "TechnicalDecisionSuperseded"
  | "TechnicalDecisionProcessReopened";

export interface DomainEvent {
  id: string;
  type: DomainEventType;
  aggregateId: string;
  actorUserId: string;
  occurredAt: string;
  correlationId: string;
  contextType: "conversation" | "group" | "project" | "account" | "community";
  contextId: string;
  targetUserId?: string;
  metadata?: Readonly<Record<string, string | number | boolean | null>>;
}

export interface EventPublisherPort {
  publish(event: DomainEvent): Promise<void>;
}

export const event = (input: Omit<DomainEvent, "occurredAt">): DomainEvent => ({
  ...input,
  occurredAt: new Date().toISOString(),
});
