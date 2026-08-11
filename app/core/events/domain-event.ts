export type DomainEventType =
  | "MessageCreated" | "GroupCreated" | "GroupInviteCreated" | "GroupMemberAdded"
  | "GroupRoleChanged" | "GroupMemberRemoved" | "FileShared" | "FileRemoved"
  | "AccessGranted" | "AccessChanged" | "AccessRevoked";

export interface DomainEvent {
  id: string;
  type: DomainEventType;
  aggregateId: string;
  actorUserId: string;
  occurredAt: string;
  correlationId: string;
  contextType: "conversation" | "group" | "project" | "account";
  contextId: string;
  targetUserId?: string;
  metadata?: Readonly<Record<string, string | number | boolean | null>>;
}

export interface EventPublisherPort { publish(event: DomainEvent): Promise<void>; }

export const event = (input: Omit<DomainEvent, "occurredAt">): DomainEvent => ({ ...input, occurredAt: new Date().toISOString() });
