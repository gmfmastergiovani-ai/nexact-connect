import type { ConversationRepositoryPort } from "./ports";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";

export class ConversationService {
  constructor(private readonly repository: ConversationRepositoryPort, private readonly events?: EventPublisherPort) {}
  searchUsers = (userId: string, query: string) => this.repository.searchUsers(userId, query);
  list = (userId: string) => this.repository.list(userId);
  createDirect = (userId: string, participantUserId: string, correlationId: string) => this.repository.createDirect(userId, participantUserId, correlationId);
  messages = (conversationId: string, userId: string, options?: { after?: string; before?: string; limit?: number }) => this.repository.messages(conversationId, userId, options);
  async send(conversationId: string, userId: string, body: string, replyToMessageId: string | null | undefined, correlationId: string) {
    const message=await this.repository.send(conversationId,userId,body,replyToMessageId,correlationId);
    await this.events?.publish(event({id:`MessageCreated:${message.id}`,type:"MessageCreated",aggregateId:message.id,actorUserId:userId,correlationId,contextType:"conversation",contextId:conversationId,metadata:{reply:Boolean(replyToMessageId)}}));
    return message;
  }
  markRead = (conversationId: string, userId: string, messageId?: string) => this.repository.markRead(conversationId, userId, messageId);
  setTyping = (conversationId: string, userId: string, active: boolean) => this.repository.setTyping(conversationId, userId, active);
  typing = (conversationId: string, userId: string) => this.repository.typing(conversationId, userId);
  edit = (messageId: string, userId: string, body: string, correlationId: string) => this.repository.edit(messageId, userId, body, correlationId);
  remove = (messageId: string, userId: string, correlationId: string) => this.repository.remove(messageId, userId, correlationId);
  search = (userId: string, query: string, filters?: { conversationId?: string; from?: string; to?: string }) => this.repository.search(userId, query, filters);
}
