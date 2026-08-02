import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const userProfiles = sqliteTable(
  "user_profiles",
  {
    id: text("id").primaryKey(),
    nexactSubjectId: text("nexact_subject_id").notNull(),
    issuer: text("issuer").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    avatarUrl: text("avatar_url"),
    locale: text("locale").notNull().default("pt-BR"),
    status: text("status").notNull().default("active"),
    lastSyncedAt: text("last_synced_at").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_user_profiles_issuer_subject").on(
      table.issuer,
      table.nexactSubjectId,
    ),
  ],
);

export const userDevices = sqliteTable(
  "user_devices",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    fingerprintHash: text("fingerprint_hash").notNull(),
    platform: text("platform").notNull(),
    clientName: text("client_name").notNull(),
    approximateLocation: text("approximate_location"),
    trusted: integer("trusted", { mode: "boolean" }).notNull().default(false),
    lastSeenAt: text("last_seen_at").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_user_devices_user_fingerprint").on(
      table.userId,
      table.fingerprintHash,
    ),
  ],
);

export const authSessions = sqliteTable(
  "auth_sessions",
  {
    id: text("id").primaryKey(),
    sessionTokenHash: text("session_token_hash").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    deviceId: text("device_id").references(() => userDevices.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("active"),
    expiresAt: text("expires_at").notNull(),
    lastActivityAt: text("last_activity_at").notNull(),
    revokedAt: text("revoked_at"),
    revocationReason: text("revocation_reason"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_auth_sessions_user_status").on(table.userId, table.status),
    index("idx_auth_sessions_expires").on(table.expiresAt),
  ],
);

export const auditEvents = sqliteTable(
  "audit_events",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    outcome: text("outcome").notNull(),
    correlationId: text("correlation_id").notNull(),
    origin: text("origin").notNull(),
    contextJson: text("context_json").notNull().default("{}"),
    occurredAt: text("occurred_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_audit_events_actor_occurred").on(table.actorId, table.occurredAt),
    index("idx_audit_events_action_occurred").on(table.action, table.occurredAt),
  ],
);

