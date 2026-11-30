import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  index,
  foreignKey,
} from "drizzle-orm/sqlite-core";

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
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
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
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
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
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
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
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_audit_events_actor_occurred").on(
      table.actorId,
      table.occurredAt,
    ),
    index("idx_audit_events_action_occurred").on(
      table.action,
      table.occurredAt,
    ),
  ],
);

export const rateLimitBuckets = sqliteTable(
  "rate_limit_buckets",
  {
    scope: text("scope").notNull(),
    keyHash: text("key_hash").notNull(),
    windowStart: integer("window_start").notNull(),
    count: integer("count").notNull().default(1),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_rate_limit_bucket").on(
      table.scope,
      table.keyHash,
      table.windowStart,
    ),
    index("idx_rate_limit_buckets_expires").on(table.expiresAt),
  ],
);

export const workspaceContexts = sqliteTable(
  "workspace_contexts",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("personal"),
    name: text("name").notNull(),
    slug: text("slug"),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("active"),
    avatarUrl: text("avatar_url"),
    language: text("language").notNull().default("pt-BR"),
    timezone: text("timezone").notNull().default("America/Sao_Paulo"),
    settingsJson: text("settings_json").notNull().default("{}"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    archivedAt: text("archived_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_workspace_contexts_slug").on(table.slug),
    index("idx_workspace_contexts_owner_status_updated").on(
      table.ownerUserId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const workspaceMemberships = sqliteTable(
  "workspace_memberships",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("active"),
    capabilitiesJson: text("capabilities_json").notNull().default("[]"),
    invitedByUserId: text("invited_by_user_id").references(
      () => userProfiles.id,
      { onDelete: "set null" },
    ),
    invitedAt: text("invited_at"),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    removedAt: text("removed_at"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_workspace_memberships_workspace_user").on(
      table.workspaceId,
      table.userId,
    ),
    index("idx_workspace_memberships_user_status").on(
      table.userId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const workspaceInvitations = sqliteTable(
  "workspace_invitations",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    inviteeUserId: text("invitee_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    role: text("role").notNull().default("contributor"),
    capabilitiesJson: text("capabilities_json").notNull().default("[]"),
    status: text("status").notNull().default("pending"),
    expiresAt: text("expires_at").notNull(),
    respondedAt: text("responded_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_workspace_invitations_pending")
      .on(table.workspaceId, table.inviteeUserId)
      .where(sql`status = 'pending'`),
    index("idx_workspace_invitations_invitee_status").on(
      table.inviteeUserId,
      table.status,
      table.expiresAt,
    ),
  ],
);

export const workspaceTeams = sqliteTable(
  "workspace_teams",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("active"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_workspace_teams_name").on(table.workspaceId, table.name),
    index("idx_workspace_teams_workspace_status").on(
      table.workspaceId,
      table.status,
    ),
  ],
);

export const workspaceTeamMemberships = sqliteTable(
  "workspace_team_memberships",
  {
    id: text("id").primaryKey(),
    teamId: text("team_id")
      .notNull()
      .references(() => workspaceTeams.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("active"),
    addedByUserId: text("added_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    removedAt: text("removed_at"),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_workspace_team_memberships_team_user").on(
      table.teamId,
      table.userId,
    ),
    index("idx_workspace_team_memberships_user_status").on(
      table.userId,
      table.status,
    ),
  ],
);

export const workspacePreferences = sqliteTable("workspace_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userProfiles.id, { onDelete: "cascade" }),
  activeWorkspaceId: text("active_workspace_id")
    .notNull()
    .references(() => workspaceContexts.id, { onDelete: "restrict" }),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userRecentResources = sqliteTable(
  "user_recent_resources",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    accessedAt: text("accessed_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_user_recent_resource").on(
      table.userId,
      table.resourceType,
      table.resourceId,
    ),
    index("idx_user_recent_workspace_accessed").on(
      table.userId,
      table.workspaceId,
      table.accessedAt,
    ),
  ],
);

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "restrict" }),
    parentProjectId: text("parent_project_id"),
    hierarchyType: text("hierarchy_type").notNull().default("project"),
    name: text("name").notNull(),
    code: text("code"),
    description: text("description").notNull().default(""),
    projectType: text("project_type").notNull().default("other"),
    primaryDiscipline: text("primary_discipline")
      .notNull()
      .default("multidisciplinary"),
    relatedDisciplinesJson: text("related_disciplines_json")
      .notNull()
      .default("[]"),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    organizationId: text("organization_id"),
    responsibleUserId: text("responsible_user_id").references(
      () => userProfiles.id,
      { onDelete: "set null" },
    ),
    status: text("status").notNull().default("active"),
    visibility: text("visibility").notNull().default("workspace"),
    language: text("language").notNull().default("pt-BR"),
    timezone: text("timezone").notNull().default("America/Sao_Paulo"),
    startDate: text("start_date"),
    targetDate: text("target_date"),
    completedAt: text("completed_at"),
    cloudRootFolderId: text("cloud_root_folder_id"),
    settingsJson: text("settings_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    archivedAt: text("archived_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_projects_workspace_status_updated").on(
      table.workspaceId,
      table.status,
      table.updatedAt,
    ),
    uniqueIndex("uq_projects_workspace_code").on(table.workspaceId, table.code),
    index("idx_projects_workspace_target_date").on(
      table.workspaceId,
      table.targetDate,
      table.id,
    ),
    index("idx_projects_owner_updated").on(table.ownerUserId, table.updatedAt),
    index("idx_projects_parent").on(table.parentProjectId),
  ],
);

export const projectMemberships = sqliteTable(
  "project_memberships",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    status: text("status").notNull().default("active"),
    capabilitiesJson: text("capabilities_json").notNull().default("[]"),
    addedByUserId: text("added_by_user_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    expiresAt: text("expires_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    removedAt: text("removed_at"),
  },
  (table) => [
    uniqueIndex("uq_project_memberships_project_user").on(
      table.projectId,
      table.userId,
    ),
    index("idx_project_memberships_user_status").on(table.userId, table.status),
  ],
);

export const projectTeamParticipations = sqliteTable(
  "project_team_participations",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    teamId: text("team_id")
      .notNull()
      .references(() => workspaceTeams.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("contributor"),
    capabilitiesJson: text("capabilities_json").notNull().default("[]"),
    status: text("status").notNull().default("active"),
    addedByUserId: text("added_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    removedAt: text("removed_at"),
  },
  (table) => [
    uniqueIndex("uq_project_team_participations_project_team").on(
      table.projectId,
      table.teamId,
    ),
    index("idx_project_team_participations_team_status").on(
      table.teamId,
      table.status,
    ),
  ],
);

export const projectResourceBindings = sqliteTable(
  "project_resource_bindings",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    status: text("status").notNull().default("active"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    revokedAt: text("revoked_at"),
  },
  (table) => [
    uniqueIndex("uq_project_resource_binding_type").on(
      table.projectId,
      table.resourceType,
    ),
    uniqueIndex("uq_project_resource_binding_resource").on(
      table.resourceType,
      table.resourceId,
    ),
    index("idx_project_resource_bindings_workspace").on(
      table.workspaceId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const projectFolders = sqliteTable(
  "project_folders",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    parentFolderId: text("parent_folder_id"),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    position: integer("position").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_project_folders_project_parent_name").on(
      table.projectId,
      table.parentFolderId,
      table.name,
    ),
  ],
);

export const projectMetadata = sqliteTable(
  "project_metadata",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: text("value").notNull(),
    valueType: text("value_type").notNull().default("text"),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_project_metadata_project_key").on(
      table.projectId,
      table.key,
    ),
  ],
);

export const projectStatusHistory = sqliteTable(
  "project_status_history",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "restrict" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    actorUserId: text("actor_user_id").notNull(),
    reason: text("reason"),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_project_status_history_project_occurred").on(
      table.projectId,
      table.occurredAt,
    ),
  ],
);

export const connectProfiles = sqliteTable("connect_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userProfiles.id, { onDelete: "cascade" }),
  professionalTitle: text("professional_title").notNull().default(""),
  professionalBio: text("professional_bio").notNull().default(""),
  specialtiesJson: text("specialties_json").notNull().default("[]"),
  availability: text("availability").notNull().default("available"),
  preferredLocale: text("preferred_locale").notNull().default("pt-BR"),
  timezone: text("timezone").notNull().default("America/Sao_Paulo"),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userPreferences = sqliteTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userProfiles.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("system"),
  language: text("language").notNull().default("pt-BR"),
  accessibilityJson: text("accessibility_json").notNull().default("{}"),
  notificationsJson: text("notifications_json").notNull().default("{}"),
  privacyJson: text("privacy_json").notNull().default("{}"),
  interfaceJson: text("interface_json").notNull().default("{}"),
  homePage: text("home_page").notNull().default("dashboard"),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userPresence = sqliteTable("user_presence", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userProfiles.id, { onDelete: "cascade" }),
  state: text("state").notNull().default("offline"),
  statusMessage: text("status_message"),
  visible: integer("visible", { mode: "boolean" }).notNull().default(true),
  lastActiveAt: text("last_active_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const organizations = sqliteTable(
  "organizations",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    slug: text("slug").notNull(),
    countryCode: text("country_code").notNull().default("BR"),
    status: text("status").notNull().default("active"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("uq_organizations_slug").on(table.slug)],
);

export const organizationMemberships = sqliteTable(
  "organization_memberships",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("active"),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_organization_memberships_org_user").on(
      table.organizationId,
      table.userId,
    ),
    index("idx_organization_memberships_user_status").on(
      table.userId,
      table.status,
    ),
  ],
);

export const conversations = sqliteTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull().default("direct"),
    status: text("status").notNull().default("active"),
    directKey: text("direct_key").notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    lastMessageAt: text("last_message_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_conversations_direct_key").on(table.directKey),
    index("idx_conversations_updated").on(table.updatedAt),
  ],
);

export const conversationParticipants = sqliteTable(
  "conversation_participants",
  {
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    lastReadMessageId: text("last_read_message_id"),
    lastReadAt: text("last_read_at"),
    archivedAt: text("archived_at"),
  },
  (table) => [
    uniqueIndex("uq_conversation_participants_pair").on(
      table.conversationId,
      table.userId,
    ),
    index("idx_conversation_participants_user").on(table.userId),
  ],
);

export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderUserId: text("sender_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    replyToMessageId: text("reply_to_message_id"),
    version: integer("version").notNull().default(1),
    editedAt: text("edited_at"),
    deletedAt: text("deleted_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_messages_conversation_created").on(
      table.conversationId,
      table.createdAt,
    ),
    index("idx_messages_sender_created").on(
      table.senderUserId,
      table.createdAt,
    ),
  ],
);

export const messageRevisions = sqliteTable("message_revisions", {
  id: text("id").primaryKey(),
  messageId: text("message_id")
    .notNull()
    .references(() => messages.id, { onDelete: "cascade" }),
  editorUserId: text("editor_user_id")
    .notNull()
    .references(() => userProfiles.id, { onDelete: "restrict" }),
  previousBody: text("previous_body").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const typingIndicators = sqliteTable(
  "typing_indicators",
  {
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_typing_conversation_user").on(
      table.conversationId,
      table.userId,
    ),
  ],
);

export const messageReceipts = sqliteTable(
  "message_receipts",
  {
    messageId: text("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    deliveredAt: text("delivered_at").notNull(),
    readAt: text("read_at"),
  },
  (table) => [
    uniqueIndex("uq_message_receipts_message_user").on(
      table.messageId,
      table.userId,
    ),
    index("idx_message_receipts_user_read").on(table.userId, table.readAt),
  ],
);

export const groups = sqliteTable(
  "groups",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    category: text("category").notNull().default("professional"),
    privacy: text("privacy").notNull().default("private"),
    settingsJson: text("settings_json").notNull().default("{}"),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    deletedAt: text("deleted_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_groups_conversation").on(table.conversationId),
    index("idx_groups_owner_status_updated").on(
      table.ownerUserId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const groupMemberships = sqliteTable(
  "group_memberships",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("active"),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    leftAt: text("left_at"),
  },
  (table) => [
    uniqueIndex("uq_group_memberships_group_user").on(
      table.groupId,
      table.userId,
    ),
    index("idx_group_memberships_user_status").on(table.userId, table.status),
    index("idx_group_memberships_group_role").on(table.groupId, table.role),
  ],
);

export const groupInvitations = sqliteTable(
  "group_invitations",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    inviteeUserId: text("invitee_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("pending"),
    expiresAt: text("expires_at").notNull(),
    respondedAt: text("responded_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_group_invitations_invitee_status").on(
      table.inviteeUserId,
      table.status,
    ),
    index("idx_group_invitations_group_status").on(table.groupId, table.status),
  ],
);

export const groupHistory = sqliteTable(
  "group_history",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    action: text("action").notNull(),
    targetUserId: text("target_user_id"),
    contextJson: text("context_json").notNull().default("{}"),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_group_history_group_occurred").on(
      table.groupId,
      table.occurredAt,
    ),
  ],
);

export const logicalFiles = sqliteTable(
  "logical_files",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    originalName: text("original_name").notNull(),
    displayName: text("display_name").notNull(),
    mimeType: text("mime_type").notNull(),
    extension: text("extension").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    storageProvider: text("storage_provider").notNull().default("r2"),
    storageKey: text("storage_key").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    deletedAt: text("deleted_at"),
    cloudSpaceId: text("cloud_space_id"),
    currentObjectId: text("current_object_id"),
    currentVersionId: text("current_version_id"),
    currentRevisionId: text("current_revision_id"),
    contentVersionNumber: integer("content_version_number")
      .notNull()
      .default(1),
    version: integer("version").notNull().default(1),
    folderId: text("folder_id"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    trashedAt: text("trashed_at"),
  },
  (table) => [
    index("idx_logical_files_storage_key").on(table.storageKey),
    index("idx_logical_files_owner_status_created").on(
      table.ownerUserId,
      table.status,
      table.createdAt,
    ),
    index("idx_logical_files_checksum").on(table.checksumSha256),
    index("idx_logical_files_cloud_folder_status").on(
      table.cloudSpaceId,
      table.folderId,
      table.status,
      table.updatedAt,
    ),
    index("idx_logical_files_cloud_extension_status").on(
      table.cloudSpaceId,
      table.extension,
      table.status,
      table.updatedAt,
    ),
    index("idx_logical_files_cloud_owner_status").on(
      table.cloudSpaceId,
      table.ownerUserId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const cloudSpaces = sqliteTable(
  "cloud_spaces",
  {
    id: text("id").primaryKey(),
    scopeType: text("scope_type").notNull(),
    scopeId: text("scope_id").notNull(),
    product: text("product").notNull(),
    name: text("name").notNull(),
    quotaBytes: integer("quota_bytes").notNull(),
    usedBytes: integer("used_bytes").notNull().default(0),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_cloud_spaces_scope_product").on(
      table.scopeType,
      table.scopeId,
      table.product,
    ),
    index("idx_cloud_spaces_scope_status").on(
      table.scopeType,
      table.scopeId,
      table.status,
    ),
  ],
);

export const cloudObjects = sqliteTable(
  "cloud_objects",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    storageKey: text("storage_key").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    mimeType: text("mime_type").notNull(),
    status: text("status").notNull().default("active"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    deletedAt: text("deleted_at"),
  },
  (table) => [
    uniqueIndex("uq_cloud_objects_provider_key").on(
      table.provider,
      table.storageKey,
    ),
    index("idx_cloud_objects_space_status_created").on(
      table.cloudSpaceId,
      table.status,
      table.createdAt,
    ),
    index("idx_cloud_objects_checksum").on(table.checksumSha256),
  ],
);

export const cloudFolders = sqliteTable(
  "cloud_folders",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    parentFolderId: text("parent_folder_id"),
    name: text("name").notNull(),
    description: text("description"),
    folderType: text("folder_type").notNull().default("standard"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    trashedAt: text("trashed_at"),
  },
  (table) => [
    index("idx_cloud_folders_space_parent_status").on(
      table.cloudSpaceId,
      table.parentFolderId,
      table.status,
    ),
    uniqueIndex("uq_cloud_folders_active_name")
      .on(table.cloudSpaceId, table.parentFolderId, table.name)
      .where(sql`status='active' AND parent_folder_id IS NOT NULL`),
    uniqueIndex("uq_cloud_folders_root_active_name")
      .on(table.cloudSpaceId, table.name)
      .where(sql`status='active' AND parent_folder_id IS NULL`),
  ],
);

export const cloudFileVersions = sqliteTable(
  "cloud_file_versions",
  {
    id: text("id").primaryKey(),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    revisionId: text("revision_id").notNull(),
    objectId: text("object_id")
      .notNull()
      .references(() => cloudObjects.id, { onDelete: "restrict" }),
    parentVersionId: text("parent_version_id"),
    versionNumber: integer("version_number").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    mimeType: text("mime_type").notNull(),
    origin: text("origin").notNull().default("web"),
    comment: text("comment"),
    reason: text("reason").notNull().default("upload"),
    status: text("status").notNull().default("active"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_cloud_file_versions_number").on(
      table.fileId,
      table.versionNumber,
    ),
    uniqueIndex("uq_cloud_file_versions_revision").on(table.revisionId),
    index("idx_cloud_file_versions_file_created").on(
      table.fileId,
      table.createdAt,
    ),
    index("idx_cloud_file_versions_file_status_number").on(
      table.fileId,
      table.status,
      table.versionNumber,
    ),
  ],
);

export const cloudSyncOperations = sqliteTable(
  "cloud_sync_operations",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    operation: text("operation").notNull(),
    resourceId: text("resource_id").notNull(),
    expectedVersion: integer("expected_version").notNull(),
    status: text("status").notNull(),
    resultJson: text("result_json"),
    errorCode: text("error_code"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_cloud_sync_idempotency").on(
      table.cloudSpaceId,
      table.clientId,
      table.idempotencyKey,
    ),
    index("idx_cloud_sync_space_created").on(
      table.cloudSpaceId,
      table.createdAt,
    ),
  ],
);
export const cloudChangeFeed = sqliteTable(
  "cloud_change_feed",
  {
    sequence: integer("sequence").primaryKey({ autoIncrement: true }),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    changeType: text("change_type").notNull(),
    revisionId: text("revision_id"),
    logicalVersion: integer("logical_version").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    payloadJson: text("payload_json").notNull().default("{}"),
    occurredAt: text("occurred_at").notNull(),
  },
  (table) => [
    index("idx_cloud_change_feed_space_sequence").on(
      table.cloudSpaceId,
      table.sequence,
    ),
    index("idx_cloud_change_feed_file_sequence").on(
      table.fileId,
      table.sequence,
    ),
  ],
);
export const cloudSyncCursors = sqliteTable(
  "cloud_sync_cursors",
  {
    token: text("token").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    lastSequence: integer("last_sequence").notNull(),
    createdAt: text("created_at").notNull(),
    lastUsedAt: text("last_used_at").notNull(),
  },
  (table) => [
    index("idx_cloud_sync_cursors_scope").on(
      table.cloudSpaceId,
      table.userId,
      table.clientId,
      table.createdAt,
    ),
  ],
);
export const cloudSyncStates = sqliteTable(
  "cloud_sync_states",
  {
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    state: text("state").notNull().default("UNKNOWN"),
    revisionId: text("revision_id"),
    checksumSha256: text("checksum_sha256"),
    lastSequence: integer("last_sequence").notNull().default(0),
    lastErrorCode: text("last_error_code"),
    attemptCount: integer("attempt_count").notNull().default(0),
    nextRetryAt: text("next_retry_at"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_cloud_sync_states_scope").on(
      table.cloudSpaceId,
      table.userId,
      table.clientId,
      table.fileId,
    ),
    index("idx_cloud_sync_states_scope_updated").on(
      table.cloudSpaceId,
      table.userId,
      table.clientId,
      table.updatedAt,
    ),
  ],
);
export const cloudSyncConflicts = sqliteTable(
  "cloud_sync_conflicts",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    expectedRevision: text("expected_revision"),
    currentRevision: text("current_revision"),
    state: text("state").notNull().default("open"),
    strategy: text("strategy"),
    createdAt: text("created_at").notNull(),
    resolvedAt: text("resolved_at"),
  },
  (table) => [
    index("idx_cloud_sync_conflicts_scope_state").on(
      table.cloudSpaceId,
      table.userId,
      table.state,
      table.createdAt,
    ),
    index("idx_cloud_sync_conflicts_file").on(table.fileId, table.createdAt),
  ],
);
export const cloudIntegrityChecks = sqliteTable(
  "cloud_integrity_checks",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    checkedObjects: integer("checked_objects").notNull(),
    missingObjects: integer("missing_objects").notNull(),
    mismatchedObjects: integer("mismatched_objects").notNull(),
    status: text("status").notNull(),
    detailsJson: text("details_json").notNull(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_cloud_integrity_space_created").on(
      table.cloudSpaceId,
      table.createdAt,
    ),
  ],
);
export const cloudShares = sqliteTable(
  "cloud_shares",
  {
    id: text("id").primaryKey(),
    cloudSpaceId: text("cloud_space_id")
      .notNull()
      .references(() => cloudSpaces.id, { onDelete: "cascade" }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    granteeType: text("grantee_type").notNull(),
    granteeId: text("grantee_id").notNull(),
    permission: text("permission").notNull(),
    effect: text("effect").notNull().default("allow"),
    inherit: integer("inherit", { mode: "boolean" }).notNull().default(true),
    status: text("status").notNull().default("active"),
    source: text("source").notNull().default("direct"),
    expiresAt: text("expires_at"),
    revokedAt: text("revoked_at"),
    revokedByUserId: text("revoked_by_user_id").references(
      () => userProfiles.id,
      { onDelete: "restrict" },
    ),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_cloud_shares_resource_active").on(
      table.cloudSpaceId,
      table.resourceType,
      table.resourceId,
      table.status,
      table.revokedAt,
    ),
    index("idx_cloud_shares_grantee_active").on(
      table.granteeType,
      table.granteeId,
      table.status,
      table.revokedAt,
    ),
    index("idx_cloud_shares_creator_active").on(
      table.createdByUserId,
      table.status,
      table.createdAt,
    ),
  ],
);

export const fileLinks = sqliteTable(
  "file_links",
  {
    id: text("id").primaryKey(),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    contextType: text("context_type").notNull(),
    contextId: text("context_id").notNull(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    deletedAt: text("deleted_at"),
  },
  (table) => [
    uniqueIndex("uq_file_links_file_context").on(
      table.fileId,
      table.contextType,
      table.contextId,
    ),
    index("idx_file_links_context_created").on(
      table.contextType,
      table.contextId,
      table.createdAt,
    ),
  ],
);

export const domainEvents = sqliteTable(
  "domain_events",
  {
    id: text("id").primaryKey(),
    eventType: text("event_type").notNull(),
    aggregateId: text("aggregate_id").notNull(),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    contextType: text("context_type").notNull(),
    contextId: text("context_id").notNull(),
    payloadJson: text("payload_json").notNull().default("{}"),
    correlationId: text("correlation_id").notNull(),
    status: text("status").notNull().default("pending"),
    occurredAt: text("occurred_at").notNull(),
    processedAt: text("processed_at"),
  },
  (table) => [
    index("idx_domain_events_status_occurred").on(
      table.status,
      table.occurredAt,
    ),
    index("idx_domain_events_aggregate").on(
      table.aggregateId,
      table.occurredAt,
    ),
  ],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => domainEvents.id, { onDelete: "cascade" }),
    recipientUserId: text("recipient_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    category: text("category").notNull(),
    origin: text("origin").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    contextType: text("context_type").notNull(),
    contextId: text("context_id").notNull(),
    href: text("href").notNull(),
    state: text("state").notNull().default("created"),
    priority: text("priority").notNull().default("normal"),
    channel: text("channel").notNull().default("in_app"),
    idempotencyKey: text("idempotency_key").notNull(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    deliveredAt: text("delivered_at"),
    readAt: text("read_at"),
  },
  (table) => [
    uniqueIndex("uq_notifications_idempotency").on(table.idempotencyKey),
    index("idx_notifications_recipient_created").on(
      table.recipientUserId,
      table.createdAt,
    ),
    index("idx_notifications_recipient_read").on(
      table.recipientUserId,
      table.readAt,
    ),
  ],
);

export const notificationPreferences = sqliteTable("notification_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userProfiles.id, { onDelete: "cascade" }),
  messages: integer("messages", { mode: "boolean" }).notNull().default(true),
  groups: integer("groups", { mode: "boolean" }).notNull().default(true),
  mentions: integer("mentions", { mode: "boolean" }).notNull().default(true),
  files: integer("files", { mode: "boolean" }).notNull().default(true),
  invitations: integer("invitations", { mode: "boolean" })
    .notNull()
    .default(true),
  administrative: integer("administrative", { mode: "boolean" })
    .notNull()
    .default(true),
  inApp: integer("in_app", { mode: "boolean" }).notNull().default(true),
  push: integer("push", { mode: "boolean" }).notNull().default(false),
  email: integer("email", { mode: "boolean" }).notNull().default(false),
  desktop: integer("desktop", { mode: "boolean" }).notNull().default(false),
  mobile: integer("mobile", { mode: "boolean" }).notNull().default(false),
  updatedAt: text("updated_at").notNull(),
});

export const communities = sqliteTable(
  "communities",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    contextType: text("context_type").notNull().default("user"),
    contextId: text("context_id").notNull(),
    tenantId: text("tenant_id"),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    categoryId: text("category_id").notNull().default("general"),
    language: text("language").notNull().default("pt-BR"),
    visibility: text("visibility").notNull().default("private"),
    lifecycleStatus: text("lifecycle_status").notNull().default("active"),
    trustStatus: text("trust_status").notNull().default("normal"),
    isFeatured: integer("is_featured", { mode: "boolean" })
      .notNull()
      .default(false),
    featuredAt: text("featured_at"),
    avatarFileId: text("avatar_file_id").references(() => logicalFiles.id, {
      onDelete: "set null",
    }),
    bannerFileId: text("banner_file_id").references(() => logicalFiles.id, {
      onDelete: "set null",
    }),
    rulesSummary: text("rules_summary").notNull().default(""),
    metadataJson: text("metadata_json").notNull().default("{}"),
    platformManaged: integer("platform_managed", { mode: "boolean" })
      .notNull()
      .default(false),
    version: integer("version").notNull().default(1),
    archivedAt: text("archived_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_communities_slug").on(table.slug),
    index("idx_communities_owner_status_updated").on(
      table.ownerUserId,
      table.lifecycleStatus,
      table.updatedAt,
    ),
    index("idx_communities_visibility_status_updated").on(
      table.visibility,
      table.lifecycleStatus,
      table.updatedAt,
    ),
    index("idx_communities_context_status").on(
      table.contextType,
      table.contextId,
      table.lifecycleStatus,
    ),
    index("idx_communities_category_visibility").on(
      table.categoryId,
      table.visibility,
      table.lifecycleStatus,
    ),
    index("idx_communities_featured_visibility").on(
      table.isFeatured,
      table.visibility,
      table.lifecycleStatus,
      table.updatedAt,
    ),
  ],
);

export const communityCategories = sqliteTable(
  "community_categories",
  {
    id: text("id").primaryKey(),
    parentId: text("parent_id"),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    iconRef: text("icon_ref"),
    position: integer("position").notNull().default(0),
    status: text("status").notNull().default("active"),
    language: text("language").notNull().default("pt-BR"),
    translationsJson: text("translations_json").notNull().default("{}"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_categories_slug").on(table.slug),
    index("idx_community_categories_parent_status_position").on(
      table.parentId,
      table.status,
      table.position,
    ),
  ],
);

export const communityCategoryAssignments = sqliteTable(
  "community_category_assignments",
  {
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => communityCategories.id, { onDelete: "restrict" }),
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_category_assignment").on(
      table.communityId,
      table.categoryId,
    ),
    index("idx_community_category_assignments_category_primary").on(
      table.categoryId,
      table.isPrimary,
      table.communityId,
    ),
  ],
);

export const communityTags = sqliteTable(
  "community_tags",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("active"),
    language: text("language").notNull().default("pt-BR"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_tags_slug").on(table.slug),
    index("idx_community_tags_status_name").on(table.status, table.name),
  ],
);

export const communityTagAssignments = sqliteTable(
  "community_tag_assignments",
  {
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => communityTags.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_tag_assignment").on(
      table.communityId,
      table.tagId,
    ),
    index("idx_community_tag_assignments_tag_community").on(
      table.tagId,
      table.communityId,
    ),
  ],
);

export const communityDirectoryStats = sqliteTable(
  "community_directory_stats",
  {
    communityId: text("community_id")
      .primaryKey()
      .references(() => communities.id, { onDelete: "cascade" }),
    memberCount: integer("member_count").notNull().default(0),
    messageCount: integer("message_count").notNull().default(0),
    discussionCount: integer("discussion_count").notNull().default(0),
    activityScore: integer("activity_score").notNull().default(0),
    lastActivityAt: text("last_activity_at"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_community_directory_stats_activity").on(
      table.activityScore,
      table.lastActivityAt,
    ),
  ],
);

export const communityDiscoveryMetrics = sqliteTable(
  "community_discovery_metrics",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    operation: text("operation").notNull(),
    categoryId: text("category_id"),
    resultCount: integer("result_count").notNull().default(0),
    latencyMs: integer("latency_ms").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_community_discovery_metrics_operation_created").on(
      table.operation,
      table.createdAt,
    ),
  ],
);

export const platformAdminAssignments = sqliteTable(
  "platform_admin_assignments",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("taxonomy_admin"),
    status: text("status").notNull().default("active"),
    expiresAt: text("expires_at"),
    createdAt: text("created_at").notNull(),
  },
);

export const communityInstitutionalIdentities = sqliteTable(
  "community_institutional_identities",
  {
    communityId: text("community_id")
      .primaryKey()
      .references(() => communities.id, { onDelete: "cascade" }),
    ownerType: text("owner_type").notNull(),
    ownerId: text("owner_id").notNull(),
    productKey: text("product_key"),
    productName: text("product_name"),
    externalReference: text("external_reference"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_community_institutional_owner").on(
      table.ownerType,
      table.ownerId,
    ),
  ],
);

export const communityVerificationRecords = sqliteTable(
  "community_verification_records",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    trustStatus: text("trust_status").notNull(),
    verificationType: text("verification_type").notNull(),
    status: text("status").notNull().default("active"),
    verifiedAt: text("verified_at").notNull(),
    verifiedBy: text("verified_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    revokedAt: text("revoked_at"),
    revokedBy: text("revoked_by").references(() => userProfiles.id, {
      onDelete: "restrict",
    }),
    reason: text("reason").notNull(),
    internalReference: text("internal_reference"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_community_verification_community_status").on(
      table.communityId,
      table.status,
      table.verifiedAt,
    ),
    index("idx_community_verification_trust_status").on(
      table.trustStatus,
      table.status,
      table.verifiedAt,
    ),
  ],
);

export const communityTrustMetrics = sqliteTable(
  "community_trust_metrics",
  {
    id: text("id").primaryKey(),
    operation: text("operation").notNull(),
    outcome: text("outcome").notNull(),
    trustStatus: text("trust_status"),
    latencyMs: integer("latency_ms").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_community_trust_metrics_operation_created").on(
      table.operation,
      table.createdAt,
    ),
  ],
);

export const communityMemberships = sqliteTable(
  "community_memberships",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"),
    role: text("role").notNull().default("member"),
    joinedAt: text("joined_at"),
    invitedAt: text("invited_at"),
    invitedBy: text("invited_by").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    approvedAt: text("approved_at"),
    approvedBy: text("approved_by").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    suspendedAt: text("suspended_at"),
    bannedAt: text("banned_at"),
    leftAt: text("left_at"),
    moderationReason: text("moderation_reason"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_community_memberships_community_user").on(
      table.communityId,
      table.userId,
    ),
    index("idx_community_memberships_community_status_role").on(
      table.communityId,
      table.status,
      table.role,
    ),
    index("idx_community_memberships_user_status_updated").on(
      table.userId,
      table.status,
      table.updatedAt,
    ),
  ],
);

export const communityInvitations = sqliteTable(
  "community_invitations",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    membershipId: text("membership_id")
      .notNull()
      .references(() => communityMemberships.id, { onDelete: "cascade" }),
    inviteeUserId: text("invitee_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("pending"),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
    respondedAt: text("responded_at"),
    cancelledAt: text("cancelled_at"),
  },
  (table) => [
    index("idx_community_invitations_invitee_status_expiry").on(
      table.inviteeUserId,
      table.status,
      table.expiresAt,
    ),
    index("idx_community_invitations_community_status_created").on(
      table.communityId,
      table.status,
      table.createdAt,
    ),
  ],
);

export const communityModerationHistory = sqliteTable(
  "community_moderation_history",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    targetUserId: text("target_user_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    reason: text("reason"),
    previousStateJson: text("previous_state_json").notNull().default("{}"),
    nextStateJson: text("next_state_json").notNull().default("{}"),
    occurredAt: text("occurred_at").notNull(),
  },
  (table) => [
    index("idx_community_moderation_community_occurred").on(
      table.communityId,
      table.occurredAt,
    ),
  ],
);

export const communityReports = sqliteTable(
  "community_reports",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("open"),
    createdAt: text("created_at").notNull(),
    reviewedAt: text("reviewed_at"),
    reviewedBy: text("reviewed_by").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    resolution: text("resolution"),
  },
  (table) => [
    index("idx_community_reports_community_status_created").on(
      table.communityId,
      table.status,
      table.createdAt,
    ),
    index("idx_community_reports_reporter_created").on(
      table.reporterId,
      table.createdAt,
    ),
  ],
);

export const communityChannels = sqliteTable(
  "community_channels",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    type: text("type").notNull().default("text"),
    visibility: text("visibility").notNull().default("community"),
    position: integer("position").notNull().default(0),
    status: text("status").notNull().default("active"),
    createdBy: text("created_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_channels_community_slug").on(
      table.communityId,
      table.slug,
    ),
    uniqueIndex("uq_community_channels_conversation").on(table.conversationId),
    index("idx_community_channels_community_status_position").on(
      table.communityId,
      table.status,
      table.position,
    ),
  ],
);

export const communityDiscussions = sqliteTable(
  "community_discussions",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    channelId: text("channel_id").references(() => communityChannels.id, {
      onDelete: "set null",
    }),
    authorId: text("author_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    tagsJson: text("tags_json").notNull().default("[]"),
    status: text("status").notNull().default("open"),
    editedAt: text("edited_at"),
    lockedAt: text("locked_at"),
    pinnedAt: text("pinned_at"),
    deletedAt: text("deleted_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_community_discussions_community_status_pinned_created").on(
      table.communityId,
      table.status,
      table.pinnedAt,
      table.createdAt,
    ),
    index("idx_community_discussions_channel_created").on(
      table.channelId,
      table.createdAt,
    ),
  ],
);

export const communityDiscussionReplies = sqliteTable(
  "community_discussion_replies",
  {
    id: text("id").primaryKey(),
    discussionId: text("discussion_id")
      .notNull()
      .references(() => communityDiscussions.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    editedAt: text("edited_at"),
    deletedAt: text("deleted_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_community_replies_discussion_created").on(
      table.discussionId,
      table.createdAt,
    ),
  ],
);

export const communityContentReactions = sqliteTable(
  "community_content_reactions",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    emoji: text("emoji").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_community_reactions_target_user_emoji").on(
      table.targetType,
      table.targetId,
      table.userId,
      table.emoji,
    ),
    index("idx_community_reactions_target").on(
      table.targetType,
      table.targetId,
    ),
  ],
);

export const technicalContexts = sqliteTable(
  "technical_contexts",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("active"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdBy: text("created_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    archivedAt: text("archived_at"),
  },
  (table) => [
    index("idx_technical_contexts_project_status_updated").on(
      table.projectId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_contexts_workspace_status").on(
      table.workspaceId,
      table.status,
    ),
  ],
);
export const technicalContextCounters = sqliteTable(
  "technical_context_counters",
  {
    technicalContextId: text("technical_context_id")
      .primaryKey()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    nextNumber: integer("next_number").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
);
export const technicalItems = sqliteTable(
  "technical_items",
  {
    id: text("id").primaryKey(),
    technicalContextId: text("technical_context_id")
      .notNull()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    number: text("number").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("open"),
    assigneeId: text("assignee_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    resourceLabel: text("resource_label").notNull(),
    resourceVersion: integer("resource_version"),
    dueAt: text("due_at"),
    idempotencyKey: text("idempotency_key"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    isBlocking: integer("is_blocking", { mode: "boolean" })
      .notNull()
      .default(false),
    version: integer("version").notNull().default(1),
    createdBy: text("created_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    archivedAt: text("archived_at"),
    reviewId: text("review_id"),
    reviewCycleId: text("review_cycle_id"),
  },
  (table) => [
    uniqueIndex("uq_technical_items_context_sequence").on(
      table.technicalContextId,
      table.sequence,
    ),
    uniqueIndex("uq_technical_items_context_number").on(
      table.technicalContextId,
      table.number,
    ),
    uniqueIndex("uq_technical_items_idempotency").on(
      table.technicalContextId,
      table.createdBy,
      table.idempotencyKey,
    ),
    index("idx_technical_items_context_status_updated").on(
      table.technicalContextId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_items_project_status_due").on(
      table.projectId,
      table.status,
      table.dueAt,
    ),
    index("idx_technical_items_assignee_status").on(
      table.assigneeId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_items_workspace_status_updated").on(
      table.workspaceId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_items_project_assignee_due").on(
      table.projectId,
      table.assigneeId,
      table.dueAt,
    ),
    index("idx_technical_items_reference").on(
      table.resourceType,
      table.resourceId,
    ),
    index("idx_technical_items_review_cycle").on(
      table.reviewId,
      table.reviewCycleId,
      table.updatedAt,
    ),
  ],
);
export const technicalItemHistory = sqliteTable(
  "technical_item_history",
  {
    id: text("id").primaryKey(),
    technicalItemId: text("technical_item_id").references(
      () => technicalItems.id,
      { onDelete: "cascade" },
    ),
    technicalContextId: text("technical_context_id")
      .notNull()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    action: text("action").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    reason: text("reason"),
    changesJson: text("changes_json").notNull().default("{}"),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_technical_history_item_occurred").on(
      table.technicalItemId,
      table.occurredAt,
    ),
    index("idx_technical_history_context_occurred").on(
      table.technicalContextId,
      table.occurredAt,
    ),
  ],
);
export const technicalResponses = sqliteTable(
  "technical_responses",
  {
    id: text("id").primaryKey(),
    technicalItemId: text("technical_item_id")
      .notNull()
      .references(() => technicalItems.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    authorUserId: text("author_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    status: text("status").notNull().default("active"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    idempotencyKey: text("idempotency_key"),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    editedAt: text("edited_at"),
    reviewCycleId: text("review_cycle_id"),
  },
  (table) => [
    uniqueIndex("uq_technical_responses_idempotency").on(
      table.technicalItemId,
      table.authorUserId,
      table.idempotencyKey,
    ),
    index("idx_technical_responses_item_created").on(
      table.technicalItemId,
      table.createdAt,
    ),
    index("idx_technical_responses_review_cycle").on(
      table.reviewCycleId,
      table.createdAt,
    ),
  ],
);
export const technicalMentions = sqliteTable(
  "technical_mentions",
  {
    id: text("id").primaryKey(),
    technicalItemId: text("technical_item_id")
      .notNull()
      .references(() => technicalItems.id, { onDelete: "cascade" }),
    technicalResponseId: text("technical_response_id").references(
      () => technicalResponses.id,
      { onDelete: "cascade" },
    ),
    mentionedUserId: text("mentioned_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    mentionedByUserId: text("mentioned_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_technical_mentions_response_user").on(
      table.technicalResponseId,
      table.mentionedUserId,
    ),
    index("idx_technical_mentions_user_created").on(
      table.mentionedUserId,
      table.createdAt,
    ),
  ],
);
export const technicalAttachments = sqliteTable(
  "technical_attachments",
  {
    id: text("id").primaryKey(),
    technicalItemId: text("technical_item_id")
      .notNull()
      .references(() => technicalItems.id, { onDelete: "cascade" }),
    technicalResponseId: text("technical_response_id").references(
      () => technicalResponses.id,
      { onDelete: "cascade" },
    ),
    fileId: text("file_id")
      .notNull()
      .references(() => logicalFiles.id, { onDelete: "cascade" }),
    attachedByUserId: text("attached_by_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_technical_attachments_scope_file").on(
      table.technicalItemId,
      table.technicalResponseId,
      table.fileId,
    ),
    uniqueIndex("uq_technical_item_attachments_file")
      .on(table.technicalItemId, table.fileId)
      .where(sql`${table.technicalResponseId} IS NULL`),
    index("idx_technical_attachments_item_created").on(
      table.technicalItemId,
      table.createdAt,
    ),
  ],
);
export const technicalReviewCounters = sqliteTable(
  "technical_review_counters",
  {
    technicalContextId: text("technical_context_id")
      .primaryKey()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    nextNumber: integer("next_number").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
);
export const technicalReviews = sqliteTable(
  "technical_reviews",
  {
    id: text("id").primaryKey(),
    technicalContextId: text("technical_context_id")
      .notNull()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    technicalItemId: text("technical_item_id")
      .notNull()
      .references(() => technicalItems.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    number: text("number").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("draft"),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    leadReviewerId: text("lead_reviewer_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    fileId: text("file_id").references(() => logicalFiles.id, {
      onDelete: "restrict",
    }),
    originalFileVersionId: text("original_file_version_id").references(
      () => cloudFileVersions.id,
      { onDelete: "restrict" },
    ),
    originalVersionNumber: integer("original_version_number"),
    resourceRevisionId: text("resource_revision_id"),
    resourceChecksum: text("resource_checksum"),
    resourceDisplayName: text("resource_display_name").notNull(),
    currentCycle: integer("current_cycle").notNull().default(0),
    dueAt: text("due_at"),
    idempotencyKey: text("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    completedAt: text("completed_at"),
    cancelledAt: text("cancelled_at"),
    currentDecisionId: text("current_decision_id"),
  },
  (table) => [
    uniqueIndex("uq_technical_reviews_context_sequence").on(
      table.technicalContextId,
      table.sequence,
    ),
    uniqueIndex("uq_technical_reviews_context_number").on(
      table.technicalContextId,
      table.number,
    ),
    uniqueIndex("uq_technical_reviews_idempotency").on(
      table.technicalContextId,
      table.requestedBy,
      table.idempotencyKey,
    ),
    index("idx_technical_reviews_project_status_due").on(
      table.projectId,
      table.status,
      table.dueAt,
    ),
    index("idx_technical_reviews_workspace_status_updated").on(
      table.workspaceId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_reviews_reviewer_status").on(
      table.leadReviewerId,
      table.status,
      table.updatedAt,
    ),
    index("idx_technical_reviews_resource").on(
      table.resourceType,
      table.resourceId,
    ),
  ],
);
export const technicalReviewAssignments = sqliteTable(
  "technical_review_assignments",
  {
    id: text("id").primaryKey(),
    reviewId: text("review_id")
      .notNull()
      .references(() => technicalReviews.id, { onDelete: "cascade" }),
    reviewerId: text("reviewer_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    role: text("role").notNull().default("reviewer"),
    assignedBy: text("assigned_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("active"),
    assignedAt: text("assigned_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_technical_review_assignments_reviewer").on(
      table.reviewId,
      table.reviewerId,
    ),
    index("idx_technical_review_assignments_user_status").on(
      table.reviewerId,
      table.status,
      table.updatedAt,
    ),
  ],
);
export const technicalReviewCycles = sqliteTable(
  "technical_review_cycles",
  {
    id: text("id").primaryKey(),
    reviewId: text("review_id")
      .notNull()
      .references(() => technicalReviews.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    status: text("status").notNull().default("open"),
    startedBy: text("started_by").references(() => userProfiles.id, {
      onDelete: "restrict",
    }),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    summary: text("summary").notNull().default(""),
    presentedFileVersionId: text("presented_file_version_id").references(
      () => cloudFileVersions.id,
      { onDelete: "restrict" },
    ),
    version: integer("version").notNull().default(1),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_technical_review_cycles_sequence").on(
      table.reviewId,
      table.sequence,
    ),
    index("idx_technical_review_cycles_review_status").on(
      table.reviewId,
      table.status,
      table.sequence,
    ),
  ],
);
export const technicalReviewOperations = sqliteTable(
  "technical_review_operations",
  {
    id: text("id").primaryKey(),
    reviewId: text("review_id")
      .notNull()
      .references(() => technicalReviews.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    operation: text("operation").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    resultVersion: integer("result_version").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_technical_review_operations_key").on(
      table.reviewId,
      table.actorUserId,
      table.operation,
      table.idempotencyKey,
    ),
  ],
);
export const technicalDecisionCounters = sqliteTable(
  "technical_decision_counters",
  {
    technicalContextId: text("technical_context_id")
      .primaryKey()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    nextNumber: integer("next_number").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
);
export const technicalDecisions = sqliteTable(
  "technical_decisions",
  {
    id: text("id").primaryKey(),
    technicalContextId: text("technical_context_id")
      .notNull()
      .references(() => technicalContexts.id, { onDelete: "cascade" }),
    reviewId: text("review_id")
      .notNull()
      .references(() => technicalReviews.id, { onDelete: "restrict" }),
    reviewCycleId: text("review_cycle_id").references(
      () => technicalReviewCycles.id,
      { onDelete: "restrict" },
    ),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaceContexts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    number: text("number").notNull(),
    decisionType: text("decision_type").notNull(),
    decidedBy: text("decided_by")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    decidedAt: text("decided_at").notNull(),
    rationale: text("rationale").notNull().default(""),
    status: text("status").notNull().default("current"),
    supersedesDecisionId: text("supersedes_decision_id"),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    fileId: text("file_id").references(() => logicalFiles.id, {
      onDelete: "restrict",
    }),
    fileVersionId: text("file_version_id").references(
      () => cloudFileVersions.id,
      { onDelete: "restrict" },
    ),
    versionNumber: integer("version_number"),
    resourceRevisionId: text("resource_revision_id"),
    resourceChecksum: text("resource_checksum"),
    resourceDisplayName: text("resource_display_name").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_technical_decisions_context_sequence").on(
      table.technicalContextId,
      table.sequence,
    ),
    uniqueIndex("uq_technical_decisions_context_number").on(
      table.technicalContextId,
      table.number,
    ),
    uniqueIndex("uq_technical_decisions_idempotency").on(
      table.reviewId,
      table.decidedBy,
      table.idempotencyKey,
    ),
    uniqueIndex("uq_technical_decisions_current_review")
      .on(table.reviewId)
      .where(sql`${table.status} = 'current'`),
    index("idx_technical_decisions_project_result").on(
      table.projectId,
      table.decisionType,
      table.decidedAt,
    ),
    index("idx_technical_decisions_workspace_status_decided").on(
      table.workspaceId,
      table.status,
      table.decidedAt,
    ),
    index("idx_technical_decisions_project_decider_decided").on(
      table.projectId,
      table.decidedBy,
      table.decidedAt,
    ),
    index("idx_technical_decisions_file_version").on(
      table.fileId,
      table.fileVersionId,
      table.status,
    ),
    index("idx_technical_decisions_supersedes").on(table.supersedesDecisionId),
  ],
);
export const technicalDecisionOperations = sqliteTable(
  "technical_decision_operations",
  {
    id: text("id").primaryKey(),
    decisionId: text("decision_id")
      .notNull()
      .references(() => technicalDecisions.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "restrict" }),
    operation: text("operation").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    resultVersion: integer("result_version").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_technical_decision_operations_key").on(
      table.decisionId,
      table.actorUserId,
      table.operation,
      table.idempotencyKey,
    ),
  ],
);

export const cadApplicationInstances = sqliteTable("cad_application_instances", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => userProfiles.id, { onDelete: "cascade" }),
  applicationId: text("application_id").notNull(),
  applicationVersion: text("application_version").notNull(),
  platform: text("platform").notNull(),
  firstSeenAt: text("first_seen_at").notNull(),
  lastSeenAt: text("last_seen_at").notNull(),
  status: text("status").notNull().default("active"),
  revokedAt: text("revoked_at"),
}, (table) => [uniqueIndex("uq_cad_instances_id_user").on(table.id, table.userId), index("idx_cad_instances_user_status").on(table.userId, table.status, table.lastSeenAt)]);

export const cadIntegrationSessions = sqliteTable("cad_integration_sessions", {
  id: text("id").primaryKey(),
  authSessionId: text("auth_session_id").notNull().unique().references(() => authSessions.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => userProfiles.id, { onDelete: "cascade" }),
  applicationInstanceId: text("application_instance_id").notNull().references(() => cadApplicationInstances.id, { onDelete: "restrict" }),
  applicationVersion: text("application_version").notNull(),
  platform: text("platform").notNull(),
  capabilitiesJson: text("capabilities_json").notNull().default("[]"),
  status: text("status").notNull().default("connected"),
  createdAt: text("created_at").notNull(),
  lastSeenAt: text("last_seen_at").notNull(),
  revokedAt: text("revoked_at"),
}, (table) => [
  uniqueIndex("uq_cad_sessions_auth_user").on(table.authSessionId, table.userId),
  index("idx_cad_sessions_user_status").on(table.userId, table.status, table.lastSeenAt),
  foreignKey({ columns: [table.applicationInstanceId, table.userId], foreignColumns: [cadApplicationInstances.id, cadApplicationInstances.userId] }),
]);

export const cadProjectContexts = sqliteTable("cad_project_contexts", {
  authSessionId: text("auth_session_id").primaryKey().references(() => cadIntegrationSessions.authSessionId, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => userProfiles.id, { onDelete: "cascade" }),
  workspaceId: text("workspace_id").notNull().references(() => workspaceContexts.id, { onDelete: "cascade" }),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  selectedAt: text("selected_at").notNull(),
  revalidatedAt: text("revalidated_at").notNull(),
}, (table) => [
  index("idx_cad_project_context_user_project").on(table.userId, table.projectId),
  foreignKey({ columns: [table.authSessionId, table.userId], foreignColumns: [cadIntegrationSessions.authSessionId, cadIntegrationSessions.userId] }),
]);

export const cadPresenceSessions = sqliteTable("cad_presence_sessions", {
  id: text("id").primaryKey(),
  cadSessionId: text("cad_session_id").notNull().references(() => cadIntegrationSessions.id, { onDelete: "cascade" }),
  authSessionId: text("auth_session_id").notNull().unique().references(() => authSessions.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => userProfiles.id, { onDelete: "cascade" }),
  applicationInstanceId: text("application_instance_id").notNull().references(() => cadApplicationInstances.id, { onDelete: "cascade" }),
  applicationId: text("application_id").notNull(),
  applicationVersion: text("application_version").notNull(),
  workspaceId: text("workspace_id").notNull().references(() => workspaceContexts.id, { onDelete: "cascade" }),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  fileId: text("file_id").references(() => logicalFiles.id, { onDelete: "set null" }),
  status: text("status").notNull().default("ACTIVE_IN_PROJECT"),
  connectedAt: text("connected_at").notNull(),
  lastSeenAt: text("last_seen_at").notNull(),
  expiresAt: text("expires_at").notNull(),
  endedAt: text("ended_at"),
}, (table) => [
  index("idx_cad_presence_project_expiry").on(table.projectId, table.status, table.expiresAt),
  index("idx_cad_presence_file_expiry").on(table.fileId, table.status, table.expiresAt),
  index("idx_cad_presence_user_project").on(table.userId, table.projectId, table.lastSeenAt),
]);

export const cadActivityEventReceipts = sqliteTable("cad_activity_event_receipts", {
  id: text("id").primaryKey(),
  cadSessionId: text("cad_session_id").notNull().references(() => cadIntegrationSessions.id, { onDelete: "cascade" }),
  actorUserId: text("actor_user_id").notNull().references(() => userProfiles.id, { onDelete: "cascade" }),
  workspaceId: text("workspace_id").notNull().references(() => workspaceContexts.id, { onDelete: "cascade" }),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  fileId: text("file_id").references(() => logicalFiles.id, { onDelete: "set null" }),
  eventType: text("event_type").notNull(),
  classification: text("classification").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  requestFingerprint: text("request_fingerprint").notNull(),
  metadataJson: text("metadata_json").notNull().default("{}"),
  clientOccurredAt: text("client_occurred_at"),
  serverReceivedAt: text("server_received_at").notNull(),
}, (table) => [
  uniqueIndex("uq_cad_activity_event_idempotency").on(table.cadSessionId, table.idempotencyKey),
  index("idx_cad_activity_project_received").on(table.projectId, table.serverReceivedAt),
  index("idx_cad_activity_actor_received").on(table.actorUserId, table.serverReceivedAt),
]);
