import type { CreateGroupInput, GroupRole } from "../domain/group";
import type { GroupRepositoryPort } from "./ports";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";

export class GroupService {
  constructor(private readonly repository: GroupRepositoryPort, private readonly events?:EventPublisherPort) {}
  list = (userId: string) => this.repository.list(userId);
  get = (groupId: string, userId: string) => this.repository.get(groupId, userId);
  async create(userId:string,input:CreateGroupInput,correlationId:string){ const group=await this.repository.create(userId,input,correlationId); await this.events?.publish(event({id:`GroupCreated:${group.id}`,type:"GroupCreated",aggregateId:group.id,actorUserId:userId,correlationId,contextType:"group",contextId:group.id})); return group; }
  update = (groupId: string, userId: string, input: Partial<CreateGroupInput>, correlationId: string) => this.repository.update(groupId, userId, input, correlationId);
  remove = (groupId: string, userId: string, correlationId: string) => this.repository.remove(groupId, userId, correlationId);
  async invite(groupId:string,userId:string,inviteeUserId:string,role:GroupRole,correlationId:string){const invitation=await this.repository.invite(groupId,userId,inviteeUserId,role,correlationId);await this.events?.publish(event({id:`GroupInviteCreated:${String(invitation.id)}`,type:"GroupInviteCreated",aggregateId:String(invitation.id),actorUserId:userId,targetUserId:inviteeUserId,correlationId,contextType:"group",contextId:groupId}));return invitation;}
  invitations = (userId: string) => this.repository.invitations(userId);
  async respond(invitationId:string,userId:string,decision:"accepted"|"declined",correlationId:string){const result=await this.repository.respond(invitationId,userId,decision,correlationId);if(decision==="accepted")await this.events?.publish(event({id:`GroupMemberAdded:${invitationId}`,type:"GroupMemberAdded",aggregateId:invitationId,actorUserId:userId,correlationId,contextType:"group",contextId:String(result.groupId)}));return result;}
  cancelInvitation = (invitationId: string, userId: string, correlationId: string) => this.repository.cancelInvitation(invitationId, userId, correlationId);
  async changeRole(groupId:string,actorId:string,memberUserId:string,role:GroupRole,correlationId:string){const member=await this.repository.changeRole(groupId,actorId,memberUserId,role,correlationId);await this.events?.publish(event({id:`GroupRoleChanged:${correlationId}`,type:"GroupRoleChanged",aggregateId:groupId,actorUserId:actorId,targetUserId:memberUserId,correlationId,contextType:"group",contextId:groupId,metadata:{role}}));return member;}
  async removeMember(groupId:string,actorId:string,memberUserId:string,correlationId:string){const result=await this.repository.removeMember(groupId,actorId,memberUserId,correlationId);await this.events?.publish(event({id:`GroupMemberRemoved:${correlationId}`,type:"GroupMemberRemoved",aggregateId:groupId,actorUserId:actorId,targetUserId:memberUserId,correlationId,contextType:"group",contextId:groupId}));return result;}
}
