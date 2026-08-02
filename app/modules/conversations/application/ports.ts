import type { ConversationSummary, MessageView } from "../domain/conversation";

export interface ConversationRepositoryPort {
  searchUsers(userId: string, query: string): Promise<Record<string, unknown>[]>;
  list(userId: string): Promise<ConversationSummary[]>;
  createDirect(userId: string, participantUserId: string, correlationId: string): Promise<string>;
  messages(conversationId: string, userId: string, options?: { after?: string; before?: string; limit?: number }): Promise<{ items: MessageView[]; nextCursor: string | null }>;
  send(conversationId: string, userId: string, body: string, replyToMessageId: string | null | undefined, correlationId: string): Promise<MessageView>;
  markRead(conversationId: string, userId: string, messageId?: string): Promise<string>;
  setTyping(conversationId: string, userId: string, active: boolean): Promise<unknown>;
  typing(conversationId: string, userId: string): Promise<{ userId: string; name: string }[]>;
  edit(messageId: string, userId: string, body: string, correlationId: string): Promise<MessageView>;
  remove(messageId: string, userId: string, correlationId: string): Promise<{ id: string; deleted: boolean }>;
  search(userId: string, query: string, filters?: { conversationId?: string; from?: string; to?: string }): Promise<Record<string, unknown>[]>;
}
