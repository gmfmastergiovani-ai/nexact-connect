const initializations = new WeakMap<object, Promise<void>>();

export function ensureDatabase(connection: D1Database): Promise<void> {
  const key = connection as unknown as object;
  const existing = initializations.get(key);
  if (existing) return existing;
  const initialization = initialize(connection).catch((error) => {
    initializations.delete(key);
    throw error;
  });
  initializations.set(key, initialization);
  return initialization;
}

async function initialize(connection: D1Database): Promise<void> {
  const conversationColumns = await connection.prepare("PRAGMA table_info(conversations)").all<{ name: string }>();
  if (conversationColumns.results.length > 0 && !conversationColumns.results.some((column) => column.name === "status")) {
    await connection.prepare("ALTER TABLE conversations ADD status TEXT DEFAULT 'active' NOT NULL").run();
  }
  await connection.batch([
    connection.prepare(`CREATE TABLE IF NOT EXISTS user_profiles (
      id TEXT PRIMARY KEY NOT NULL,
      nexact_subject_id TEXT NOT NULL,
      issuer TEXT NOT NULL,
      display_name TEXT NOT NULL,
      email TEXT NOT NULL,
      avatar_url TEXT,
      locale TEXT DEFAULT 'pt-BR' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      last_synced_at TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_user_profiles_issuer_subject
      ON user_profiles (issuer, nexact_subject_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS user_devices (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      fingerprint_hash TEXT NOT NULL,
      platform TEXT NOT NULL,
      client_name TEXT NOT NULL,
      approximate_location TEXT,
      trusted INTEGER DEFAULT 0 NOT NULL,
      last_seen_at TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_user_devices_user_fingerprint
      ON user_devices (user_id, fingerprint_hash)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS auth_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      session_token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      device_id TEXT REFERENCES user_devices(id) ON DELETE SET NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      expires_at TEXT NOT NULL,
      last_activity_at TEXT NOT NULL,
      revoked_at TEXT,
      revocation_reason TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_status
      ON auth_sessions (user_id, status)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires
      ON auth_sessions (expires_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY NOT NULL,
      actor_id TEXT,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT,
      outcome TEXT NOT NULL,
      correlation_id TEXT NOT NULL,
      origin TEXT NOT NULL,
      context_json TEXT DEFAULT '{}' NOT NULL,
      occurred_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_audit_events_actor_occurred
      ON audit_events (actor_id, occurred_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_audit_events_action_occurred
      ON audit_events (action, occurred_at)`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_update
      BEFORE UPDATE ON audit_events BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_delete
      BEFORE DELETE ON audit_events BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS rate_limit_buckets (
      scope TEXT NOT NULL, key_hash TEXT NOT NULL, window_start INTEGER NOT NULL,
      count INTEGER DEFAULT 1 NOT NULL, expires_at INTEGER NOT NULL,
      PRIMARY KEY (scope,key_hash,window_start)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_expires
      ON rate_limit_buckets (expires_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_contexts (
      id TEXT PRIMARY KEY NOT NULL,
      owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      kind TEXT DEFAULT 'personal' NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_contexts_owner_kind
      ON workspace_contexts (owner_user_id, kind)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE RESTRICT,
      parent_project_id TEXT,
      hierarchy_type TEXT DEFAULT 'project' NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      organization_id TEXT,
      status TEXT DEFAULT 'active' NOT NULL,
      visibility TEXT DEFAULT 'private' NOT NULL,
      language TEXT DEFAULT 'pt-BR' NOT NULL,
      settings_json TEXT DEFAULT '{}' NOT NULL,
      version INTEGER DEFAULT 1 NOT NULL,
      archived_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_projects_workspace_status_updated
      ON projects (workspace_id, status, updated_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_projects_owner_updated
      ON projects (owner_user_id, updated_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_projects_parent
      ON projects (parent_project_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_memberships (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      expires_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_memberships_project_user
      ON project_memberships (project_id, user_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_project_memberships_user_status
      ON project_memberships (user_id, status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_folders (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      parent_folder_id TEXT,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      position INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_folders_project_parent_name
      ON project_folders (project_id, parent_folder_id, name)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_metadata (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      value_type TEXT DEFAULT 'text' NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_metadata_project_key
      ON project_metadata (project_id, key)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_status_history (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
      from_status TEXT,
      to_status TEXT NOT NULL,
      actor_user_id TEXT NOT NULL,
      reason TEXT,
      occurred_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_project_status_history_project_occurred
      ON project_status_history (project_id, occurred_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS connect_profiles (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      professional_title TEXT DEFAULT '' NOT NULL,
      professional_bio TEXT DEFAULT '' NOT NULL,
      specialties_json TEXT DEFAULT '[]' NOT NULL,
      availability TEXT DEFAULT 'available' NOT NULL,
      preferred_locale TEXT DEFAULT 'pt-BR' NOT NULL,
      timezone TEXT DEFAULT 'America/Sao_Paulo' NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      theme TEXT DEFAULT 'system' NOT NULL,
      language TEXT DEFAULT 'pt-BR' NOT NULL,
      accessibility_json TEXT DEFAULT '{}' NOT NULL,
      notifications_json TEXT DEFAULT '{}' NOT NULL,
      privacy_json TEXT DEFAULT '{}' NOT NULL,
      interface_json TEXT DEFAULT '{}' NOT NULL,
      home_page TEXT DEFAULT 'dashboard' NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS user_presence (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      state TEXT DEFAULT 'offline' NOT NULL,
      status_message TEXT,
      visible INTEGER DEFAULT 1 NOT NULL,
      last_active_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      country_code TEXT DEFAULT 'BR' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS organization_memberships (
      id TEXT PRIMARY KEY NOT NULL,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      joined_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_organization_memberships_org_user
      ON organization_memberships (organization_id, user_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_organization_memberships_user_status
      ON organization_memberships (user_id, status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY NOT NULL, kind TEXT DEFAULT 'direct' NOT NULL, status TEXT DEFAULT 'active' NOT NULL,
      direct_key TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      last_message_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations (updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS conversation_participants (
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      joined_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, last_read_message_id TEXT, last_read_at TEXT, archived_at TEXT,
      UNIQUE(conversation_id, user_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_conversation_participants_user ON conversation_participants (user_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY NOT NULL, conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT, body TEXT NOT NULL,
      reply_to_message_id TEXT, version INTEGER DEFAULT 1 NOT NULL, edited_at TEXT, deleted_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages (conversation_id, created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_messages_sender_created ON messages (sender_user_id, created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS message_revisions (
      id TEXT PRIMARY KEY NOT NULL, message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      editor_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      previous_body TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS typing_indicators (
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE, expires_at TEXT NOT NULL,
      UNIQUE(conversation_id, user_id)
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS message_receipts (
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      delivered_at TEXT NOT NULL, read_at TEXT, UNIQUE(message_id,user_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_message_receipts_user_read ON message_receipts (user_id,read_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY NOT NULL, conversation_id TEXT NOT NULL UNIQUE REFERENCES conversations(id) ON DELETE RESTRICT,
      name TEXT NOT NULL, description TEXT DEFAULT '' NOT NULL, image_url TEXT, category TEXT DEFAULT 'professional' NOT NULL,
      privacy TEXT DEFAULT 'private' NOT NULL, settings_json TEXT DEFAULT '{}' NOT NULL,
      owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT, status TEXT DEFAULT 'active' NOT NULL,
      version INTEGER DEFAULT 1 NOT NULL, deleted_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_groups_owner_status_updated ON groups (owner_user_id,status,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS group_memberships (
      id TEXT PRIMARY KEY NOT NULL, group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE, role TEXT DEFAULT 'member' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL, joined_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, left_at TEXT,
      UNIQUE(group_id,user_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_group_memberships_user_status ON group_memberships (user_id,status)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_group_memberships_group_role ON group_memberships (group_id,role)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS group_invitations (
      id TEXT PRIMARY KEY NOT NULL, group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      invitee_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      invited_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      role TEXT DEFAULT 'member' NOT NULL, status TEXT DEFAULT 'pending' NOT NULL, expires_at TEXT NOT NULL,
      responded_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_group_invitations_invitee_status ON group_invitations (invitee_user_id,status)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_group_invitations_group_status ON group_invitations (group_id,status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS group_history (
      id TEXT PRIMARY KEY NOT NULL, group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      actor_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT, action TEXT NOT NULL,
      target_user_id TEXT, context_json TEXT DEFAULT '{}' NOT NULL, occurred_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_group_history_group_occurred ON group_history (group_id,occurred_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS logical_files (
      id TEXT PRIMARY KEY NOT NULL, owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      original_name TEXT NOT NULL, display_name TEXT NOT NULL, mime_type TEXT NOT NULL, extension TEXT NOT NULL,
      size_bytes INTEGER NOT NULL, checksum_sha256 TEXT NOT NULL, storage_provider TEXT DEFAULT 'r2' NOT NULL,
      storage_key TEXT NOT NULL UNIQUE, status TEXT DEFAULT 'active' NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, deleted_at TEXT
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_logical_files_owner_status_created ON logical_files (owner_user_id,status,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_logical_files_checksum ON logical_files (checksum_sha256)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS file_links (
      id TEXT PRIMARY KEY NOT NULL, file_id TEXT NOT NULL REFERENCES logical_files(id) ON DELETE CASCADE,
      context_type TEXT NOT NULL, context_id TEXT NOT NULL,
      created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, deleted_at TEXT,
      UNIQUE(file_id,context_type,context_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_file_links_context_created ON file_links (context_type,context_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS domain_events (id TEXT PRIMARY KEY NOT NULL,event_type TEXT NOT NULL,aggregate_id TEXT NOT NULL,actor_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,context_type TEXT NOT NULL,context_id TEXT NOT NULL,payload_json TEXT DEFAULT '{}' NOT NULL,correlation_id TEXT NOT NULL,status TEXT DEFAULT 'pending' NOT NULL,occurred_at TEXT NOT NULL,processed_at TEXT)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_domain_events_status_occurred ON domain_events (status,occurred_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_domain_events_aggregate ON domain_events (aggregate_id,occurred_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY NOT NULL,event_id TEXT NOT NULL REFERENCES domain_events(id) ON DELETE CASCADE,recipient_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,type TEXT NOT NULL,category TEXT NOT NULL,origin TEXT NOT NULL,title TEXT NOT NULL,summary TEXT NOT NULL,context_type TEXT NOT NULL,context_id TEXT NOT NULL,href TEXT NOT NULL,state TEXT DEFAULT 'created' NOT NULL,priority TEXT DEFAULT 'normal' NOT NULL,channel TEXT DEFAULT 'in_app' NOT NULL,idempotency_key TEXT NOT NULL UNIQUE,metadata_json TEXT DEFAULT '{}' NOT NULL,created_at TEXT NOT NULL,delivered_at TEXT,read_at TEXT)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created ON notifications (recipient_user_id,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read ON notifications (recipient_user_id,read_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS notification_preferences (user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,messages INTEGER DEFAULT 1 NOT NULL,groups INTEGER DEFAULT 1 NOT NULL,mentions INTEGER DEFAULT 1 NOT NULL,files INTEGER DEFAULT 1 NOT NULL,invitations INTEGER DEFAULT 1 NOT NULL,administrative INTEGER DEFAULT 1 NOT NULL,in_app INTEGER DEFAULT 1 NOT NULL,push INTEGER DEFAULT 0 NOT NULL,email INTEGER DEFAULT 0 NOT NULL,desktop INTEGER DEFAULT 0 NOT NULL,mobile INTEGER DEFAULT 0 NOT NULL,updated_at TEXT NOT NULL)`),
  ]);
  await connection.prepare("PRAGMA optimize").run();
}
