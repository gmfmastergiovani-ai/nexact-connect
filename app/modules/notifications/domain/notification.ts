export type NotificationCategory = "messages" | "groups" | "mentions" | "files" | "invitations" | "administrative";
export type NotificationState = "created" | "pending" | "delivered" | "read" | "discarded" | "failed";
export type NotificationPriority = "low" | "normal" | "high";
export type NotificationChannel = "in_app" | "push" | "email" | "desktop" | "mobile";

export interface NotificationView {
  id: string; type: string; category: NotificationCategory; title: string; summary: string;
  contextType: string; contextId: string; href: string | null; state: NotificationState;
  priority: NotificationPriority; channel: NotificationChannel; createdAt: string;
  deliveredAt: string | null; readAt: string | null;
}

export interface NotificationPreferences {
  messages: boolean; groups: boolean; mentions: boolean; files: boolean;
  invitations: boolean; administrative: boolean; inApp: boolean;
  push: boolean; email: boolean; desktop: boolean; mobile: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  messages: true, groups: true, mentions: true, files: true, invitations: true,
  administrative: true, inApp: true, push: false, email: false, desktop: false, mobile: false,
};
