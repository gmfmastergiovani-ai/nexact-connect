import type { DomainEvent } from "@/app/core/events/domain-event";
import type { NotificationCategory, NotificationPreferences, NotificationView } from "../domain/notification";

export interface NotificationRepositoryPort {
  claim(event: DomainEvent): Promise<boolean>;
  actorName(userId: string): Promise<string>;
  recipients(event: DomainEvent): Promise<string[]>;
  preferences(userId: string): Promise<NotificationPreferences>;
  create(input: { event: DomainEvent; recipientUserId: string; category: NotificationCategory; title: string; summary: string; href: string; priority: "low"|"normal"|"high" }): Promise<string | null>;
  markDelivered(id: string): Promise<void>;
  markFailed(id: string): Promise<void>;
  completeEvent(eventId: string): Promise<void>;
  list(userId: string, cursor?: string, limit?: number): Promise<{ items: NotificationView[]; nextCursor: string | null }>;
  unreadCount(userId: string): Promise<number>;
  markRead(id: string, userId: string): Promise<void>;
  markAllRead(userId: string): Promise<number>;
  updatePreferences(userId: string, patch: Partial<NotificationPreferences>): Promise<NotificationPreferences>;
}

export interface NotificationDeliveryProvider { readonly channel: "in_app"; deliver(id: string): Promise<void>; }
