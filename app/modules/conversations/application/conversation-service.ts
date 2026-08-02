import type { ConversationRepositoryPort } from "./ports";

export class ConversationService {
  constructor(private readonly repository: ConversationRepositoryPort) {}
  searchUsers = (userId: string, query: string) => this.repository.searchUsers(userId, query);
  list = (userId: string) => this.repository.list(userId);
  createDirect = (userId: string, participantUserId: string) => this.repository.createDirect(userId, participantUserId);
  messages = (conversationId: string, userId: string, options?: { after?: string; before?: string; limit?: number }) => this.repository.messages(conversationId, userId, options);
  send = (conversationId: string, userId: string, body: string, replyToMessageId?: string | null) => this.repository.send(conversationId, userId, body, replyToMessageId);
  markRead = (conversationId: string, userId: string, messageId?: string) => this.repository.markRead(conversationId, userId, messageId);
  setTyping = (conversationId: string, userId: string, active: boolean) => this.repository.setTyping(conversationId, userId, active);
  typing = (conversationId: string, userId: string) => this.repository.typing(conversationId, userId);
  edit = (messageId: string, userId: string, body: string) => this.repository.edit(messageId, userId, body);
  remove = (messageId: string, userId: string) => this.repository.remove(messageId, userId);
  search = (userId: string, query: string, filters?: { conversationId?: string; from?: string; to?: string }) => this.repository.search(userId, query, filters);
}
