import type { CreateGroupInput, GroupMemberView, GroupRole, GroupSummary } from "../domain/group";

export interface GroupRepositoryPort {
  list(userId: string): Promise<GroupSummary[]>;
  get(groupId: string, userId: string): Promise<GroupSummary & { members: GroupMemberView[]; history: Record<string, unknown>[] }>;
  create(userId: string, input: CreateGroupInput, correlationId: string): Promise<GroupSummary>;
  update(groupId: string, userId: string, input: Partial<CreateGroupInput>, correlationId: string): Promise<GroupSummary>;
  remove(groupId: string, userId: string, correlationId: string): Promise<{ id: string; deleted: true }>;
  invite(groupId: string, userId: string, inviteeUserId: string, role: GroupRole, correlationId: string): Promise<Record<string, unknown>>;
  invitations(userId: string): Promise<Record<string, unknown>[]>;
  respond(invitationId: string, userId: string, decision: "accepted" | "declined", correlationId: string): Promise<Record<string, unknown>>;
  cancelInvitation(invitationId: string, userId: string, correlationId: string): Promise<Record<string, unknown>>;
  changeRole(groupId: string, actorId: string, memberUserId: string, role: GroupRole, correlationId: string): Promise<GroupMemberView>;
  removeMember(groupId: string, actorId: string, memberUserId: string, correlationId: string): Promise<{ removed: true }>;
}
