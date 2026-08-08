import type { CreateGroupInput, GroupRole } from "../domain/group";
import type { GroupRepositoryPort } from "./ports";

export class GroupService {
  constructor(private readonly repository: GroupRepositoryPort) {}
  list = (userId: string) => this.repository.list(userId);
  get = (groupId: string, userId: string) => this.repository.get(groupId, userId);
  create = (userId: string, input: CreateGroupInput, correlationId: string) => this.repository.create(userId, input, correlationId);
  update = (groupId: string, userId: string, input: Partial<CreateGroupInput>, correlationId: string) => this.repository.update(groupId, userId, input, correlationId);
  remove = (groupId: string, userId: string, correlationId: string) => this.repository.remove(groupId, userId, correlationId);
  invite = (groupId: string, userId: string, inviteeUserId: string, role: GroupRole, correlationId: string) => this.repository.invite(groupId, userId, inviteeUserId, role, correlationId);
  invitations = (userId: string) => this.repository.invitations(userId);
  respond = (invitationId: string, userId: string, decision: "accepted" | "declined", correlationId: string) => this.repository.respond(invitationId, userId, decision, correlationId);
  cancelInvitation = (invitationId: string, userId: string, correlationId: string) => this.repository.cancelInvitation(invitationId, userId, correlationId);
  changeRole = (groupId: string, actorId: string, memberUserId: string, role: GroupRole, correlationId: string) => this.repository.changeRole(groupId, actorId, memberUserId, role, correlationId);
  removeMember = (groupId: string, actorId: string, memberUserId: string, correlationId: string) => this.repository.removeMember(groupId, actorId, memberUserId, correlationId);
}
