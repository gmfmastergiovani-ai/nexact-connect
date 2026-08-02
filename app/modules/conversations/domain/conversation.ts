export type ConversationStatus = "active" | "archived";

export interface ConversationSummary {
  id: string;
  participant: { id: string; name: string; email: string; avatarUrl: string | null; presence: string };
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderUserId: string;
  senderName: string;
  body: string;
  replyToMessageId: string | null;
  version: number;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  deliveredAt: string | null;
  readAt: string | null;
}
