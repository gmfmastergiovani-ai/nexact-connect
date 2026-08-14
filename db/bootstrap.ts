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
  const fileColumns = await connection.prepare("PRAGMA table_info(logical_files)").all<{ name: string }>();
  for (const [name, definition] of [["cloud_space_id","TEXT"],["current_object_id","TEXT"],["current_version_id","TEXT"],["current_revision_id","TEXT"],["content_version_number","INTEGER DEFAULT 1 NOT NULL"],["version","INTEGER DEFAULT 1 NOT NULL"],["folder_id","TEXT"],["metadata_json","TEXT DEFAULT '{}' NOT NULL"],["trashed_at","TEXT"]] as const) {
    if (fileColumns.results.length > 0 && !fileColumns.results.some(column=>column.name===name)) await connection.prepare(`ALTER TABLE logical_files ADD ${name} ${definition}`).run();
  }
  const shareColumns = await connection.prepare("PRAGMA table_info(cloud_shares)").all<{ name: string }>();
  for (const [name, definition] of [["effect","TEXT DEFAULT 'allow' NOT NULL"],["inherit","INTEGER DEFAULT 1 NOT NULL"],["status","TEXT DEFAULT 'active' NOT NULL"],["source","TEXT DEFAULT 'direct' NOT NULL"],["revoked_by_user_id","TEXT"],["updated_at","TEXT DEFAULT '' NOT NULL"]] as const) {
    if (shareColumns.results.length > 0 && !shareColumns.results.some(column=>column.name===name)) await connection.prepare(`ALTER TABLE cloud_shares ADD ${name} ${definition}`).run();
  }
  if (shareColumns.results.length > 0) await connection.prepare(`UPDATE cloud_shares SET updated_at=CASE WHEN updated_at='' THEN created_at ELSE updated_at END,status=CASE WHEN revoked_at IS NULL THEN status ELSE 'revoked' END,permission=CASE permission WHEN 'view' THEN 'viewer' WHEN 'download' THEN 'viewer' WHEN 'edit' THEN 'editor' WHEN 'manage' THEN 'manager' ELSE permission END`).run();
  const communityColumns = await connection.prepare("PRAGMA table_info(communities)").all<{ name: string }>();
  for (const [name, definition] of [["is_featured", "INTEGER DEFAULT 0 NOT NULL"], ["featured_at", "TEXT"]] as const) {
    if (communityColumns.results.length > 0 && !communityColumns.results.some(column => column.name === name)) await connection.prepare(`ALTER TABLE communities ADD ${name} ${definition}`).run();
  }
  const workspaceColumns = await connection.prepare("PRAGMA table_info(workspace_contexts)").all<{ name: string }>();
  for (const [name, definition] of [
    ["slug", "TEXT"], ["description", "TEXT DEFAULT '' NOT NULL"], ["status", "TEXT DEFAULT 'active' NOT NULL"],
    ["avatar_url", "TEXT"], ["language", "TEXT DEFAULT 'pt-BR' NOT NULL"],
    ["timezone", "TEXT DEFAULT 'America/Sao_Paulo' NOT NULL"], ["settings_json", "TEXT DEFAULT '{}' NOT NULL"],
    ["metadata_json", "TEXT DEFAULT '{}' NOT NULL"], ["version", "INTEGER DEFAULT 1 NOT NULL"],
    ["archived_at", "TEXT"], ["updated_at", "TEXT DEFAULT '' NOT NULL"],
  ] as const) {
    if (workspaceColumns.results.length > 0 && !workspaceColumns.results.some((column) => column.name === name)) {
      await connection.prepare(`ALTER TABLE workspace_contexts ADD ${name} ${definition}`).run();
    }
  }
  if (workspaceColumns.results.length > 0) {
    await connection.prepare("UPDATE workspace_contexts SET updated_at=CASE WHEN updated_at='' THEN created_at ELSE updated_at END").run();
  }
  const workspaceMembershipColumns = await connection.prepare("PRAGMA table_info(workspace_memberships)").all<{ name: string }>();
  for (const [name, definition] of [["invited_by_user_id","TEXT"],["invited_at","TEXT"],["removed_at","TEXT"],["metadata_json","TEXT DEFAULT '{}' NOT NULL"],["version","INTEGER DEFAULT 1 NOT NULL"]] as const) {
    if (workspaceMembershipColumns.results.length > 0 && !workspaceMembershipColumns.results.some(column=>column.name===name)) await connection.prepare(`ALTER TABLE workspace_memberships ADD ${name} ${definition}`).run();
  }
  const projectColumns = await connection.prepare("PRAGMA table_info(projects)").all<{ name: string }>();
  for (const [name, definition] of [
    ["code", "TEXT"], ["project_type", "TEXT DEFAULT 'other' NOT NULL"],
    ["primary_discipline", "TEXT DEFAULT 'multidisciplinary' NOT NULL"], ["related_disciplines_json", "TEXT DEFAULT '[]' NOT NULL"],
    ["responsible_user_id", "TEXT"], ["timezone", "TEXT DEFAULT 'America/Sao_Paulo' NOT NULL"],
    ["start_date", "TEXT"], ["target_date", "TEXT"], ["completed_at", "TEXT"], ["cloud_root_folder_id", "TEXT"],
  ] as const) {
    if (projectColumns.results.length > 0 && !projectColumns.results.some((column) => column.name === name)) {
      await connection.prepare(`ALTER TABLE projects ADD ${name} ${definition}`).run();
    }
  }
  if (projectColumns.results.length > 0) {
    await connection.prepare("UPDATE projects SET responsible_user_id=owner_user_id WHERE responsible_user_id IS NULL").run();
    await connection.prepare("UPDATE projects SET timezone=COALESCE((SELECT timezone FROM workspace_contexts w WHERE w.id=projects.workspace_id),'America/Sao_Paulo') WHERE timezone IS NULL OR timezone=''").run();
  }
  const projectMembershipColumns = await connection.prepare("PRAGMA table_info(project_memberships)").all<{ name: string }>();
  for (const [name, definition] of [["capabilities_json","TEXT DEFAULT '[]' NOT NULL"],["added_by_user_id","TEXT"],["updated_at","TEXT DEFAULT '' NOT NULL"],["removed_at","TEXT"]] as const) {
    if (projectMembershipColumns.results.length > 0 && !projectMembershipColumns.results.some(column=>column.name===name)) await connection.prepare(`ALTER TABLE project_memberships ADD ${name} ${definition}`).run();
  }
  if(projectMembershipColumns.results.length>0)await connection.prepare("UPDATE project_memberships SET updated_at=CASE WHEN updated_at='' THEN created_at ELSE updated_at END").run();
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
      slug TEXT,
      description TEXT DEFAULT '' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      avatar_url TEXT,
      language TEXT DEFAULT 'pt-BR' NOT NULL,
      timezone TEXT DEFAULT 'America/Sao_Paulo' NOT NULL,
      settings_json TEXT DEFAULT '{}' NOT NULL,
      metadata_json TEXT DEFAULT '{}' NOT NULL,
      version INTEGER DEFAULT 1 NOT NULL,
      archived_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`DROP INDEX IF EXISTS uq_workspace_contexts_owner_kind`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_contexts_personal_owner
      ON workspace_contexts (owner_user_id) WHERE kind='personal' AND status!='deleted'`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_contexts_slug ON workspace_contexts (slug) WHERE slug IS NOT NULL`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_workspace_contexts_owner_status_updated
      ON workspace_contexts (owner_user_id,status,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_memberships (
      id TEXT PRIMARY KEY NOT NULL,
      workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      capabilities_json TEXT DEFAULT '[]' NOT NULL,
      invited_by_user_id TEXT REFERENCES user_profiles(id),invited_at TEXT,removed_at TEXT,metadata_json TEXT DEFAULT '{}' NOT NULL,version INTEGER DEFAULT 1 NOT NULL,
      joined_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      UNIQUE(workspace_id,user_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_workspace_memberships_user_status
      ON workspace_memberships (user_id,status,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_invitations (id TEXT PRIMARY KEY NOT NULL,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,invitee_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,invited_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,role TEXT DEFAULT 'contributor' NOT NULL,capabilities_json TEXT DEFAULT '[]' NOT NULL,status TEXT DEFAULT 'pending' NOT NULL,expires_at TEXT NOT NULL,responded_at TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_invitations_pending ON workspace_invitations(workspace_id,invitee_user_id) WHERE status='pending'`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_workspace_invitations_invitee_status ON workspace_invitations(invitee_user_id,status,expires_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_teams (id TEXT PRIMARY KEY NOT NULL,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,name TEXT NOT NULL,description TEXT DEFAULT '' NOT NULL,status TEXT DEFAULT 'active' NOT NULL,created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_teams_name ON workspace_teams(workspace_id,name)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_workspace_teams_workspace_status ON workspace_teams(workspace_id,status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_team_memberships (id TEXT PRIMARY KEY NOT NULL,team_id TEXT NOT NULL REFERENCES workspace_teams(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,role TEXT DEFAULT 'member' NOT NULL,status TEXT DEFAULT 'active' NOT NULL,added_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,joined_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,removed_at TEXT,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_workspace_team_memberships_team_user ON workspace_team_memberships(team_id,user_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_workspace_team_memberships_user_status ON workspace_team_memberships(user_id,status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS workspace_preferences (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      active_workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE RESTRICT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS user_recent_resources (id TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,resource_type TEXT NOT NULL,resource_id TEXT NOT NULL,accessed_at TEXT NOT NULL)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_user_recent_resource ON user_recent_resources(user_id,resource_type,resource_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_user_recent_workspace_accessed ON user_recent_resources(user_id,workspace_id,accessed_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE RESTRICT,
      parent_project_id TEXT,
      hierarchy_type TEXT DEFAULT 'project' NOT NULL,
      name TEXT NOT NULL,
      code TEXT,
      description TEXT DEFAULT '' NOT NULL,
      project_type TEXT DEFAULT 'other' NOT NULL,
      primary_discipline TEXT DEFAULT 'multidisciplinary' NOT NULL,
      related_disciplines_json TEXT DEFAULT '[]' NOT NULL,
      owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      organization_id TEXT,
      responsible_user_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      visibility TEXT DEFAULT 'workspace' NOT NULL,
      language TEXT DEFAULT 'pt-BR' NOT NULL,
      timezone TEXT DEFAULT 'America/Sao_Paulo' NOT NULL,
      start_date TEXT,
      target_date TEXT,
      completed_at TEXT,
      cloud_root_folder_id TEXT,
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
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_projects_workspace_code
      ON projects (workspace_id, code)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_projects_workspace_target_date
      ON projects (workspace_id, target_date, id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_projects_parent
      ON projects (parent_project_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_memberships (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL,
      capabilities_json TEXT DEFAULT '[]' NOT NULL,added_by_user_id TEXT REFERENCES user_profiles(id),expires_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,removed_at TEXT
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_memberships_project_user
      ON project_memberships (project_id, user_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_project_memberships_user_status
      ON project_memberships (user_id, status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_team_participations (id TEXT PRIMARY KEY NOT NULL,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,team_id TEXT NOT NULL REFERENCES workspace_teams(id) ON DELETE CASCADE,role TEXT DEFAULT 'contributor' NOT NULL,capabilities_json TEXT DEFAULT '[]' NOT NULL,status TEXT DEFAULT 'active' NOT NULL,added_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,removed_at TEXT)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_team_participations_project_team ON project_team_participations(project_id,team_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_project_team_participations_team_status ON project_team_participations(team_id,status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS project_resource_bindings (id TEXT PRIMARY KEY NOT NULL,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,resource_type TEXT NOT NULL,resource_id TEXT NOT NULL,status TEXT DEFAULT 'active' NOT NULL,metadata_json TEXT DEFAULT '{}' NOT NULL,created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revoked_at TEXT)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_resource_binding_type ON project_resource_bindings(project_id,resource_type)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_project_resource_binding_resource ON project_resource_bindings(resource_type,resource_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_project_resource_bindings_workspace ON project_resource_bindings(workspace_id,status,updated_at)`),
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
      storage_key TEXT NOT NULL, status TEXT DEFAULT 'active' NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, deleted_at TEXT,
      cloud_space_id TEXT, current_object_id TEXT, current_version_id TEXT, current_revision_id TEXT, content_version_number INTEGER DEFAULT 1 NOT NULL, version INTEGER DEFAULT 1 NOT NULL,
      folder_id TEXT, metadata_json TEXT DEFAULT '{}' NOT NULL, trashed_at TEXT
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_logical_files_owner_status_created ON logical_files (owner_user_id,status,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_logical_files_checksum ON logical_files (checksum_sha256)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_spaces (
      id TEXT PRIMARY KEY NOT NULL, scope_type TEXT NOT NULL, scope_id TEXT NOT NULL, product TEXT NOT NULL,
      name TEXT NOT NULL, quota_bytes INTEGER NOT NULL, used_bytes INTEGER DEFAULT 0 NOT NULL,
      status TEXT DEFAULT 'active' NOT NULL, version INTEGER DEFAULT 1 NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      UNIQUE(scope_type,scope_id,product)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_spaces_scope_status ON cloud_spaces (scope_type,scope_id,status)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_objects (
      id TEXT PRIMARY KEY NOT NULL, cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE RESTRICT,
      provider TEXT NOT NULL, storage_key TEXT NOT NULL, size_bytes INTEGER NOT NULL, checksum_sha256 TEXT NOT NULL,
      mime_type TEXT NOT NULL, status TEXT DEFAULT 'active' NOT NULL, created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      created_at TEXT NOT NULL, deleted_at TEXT, UNIQUE(provider,storage_key)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_objects_space_status_created ON cloud_objects (cloud_space_id,status,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_objects_checksum ON cloud_objects (checksum_sha256)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_folders (
      id TEXT PRIMARY KEY NOT NULL, cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,
      parent_folder_id TEXT, name TEXT NOT NULL, description TEXT, folder_type TEXT DEFAULT 'standard' NOT NULL, metadata_json TEXT DEFAULT '{}' NOT NULL, status TEXT DEFAULT 'active' NOT NULL, version INTEGER DEFAULT 1 NOT NULL,
      created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, trashed_at TEXT
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_folders_space_parent_status ON cloud_folders (cloud_space_id,parent_folder_id,status)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_cloud_folders_active_name ON cloud_folders (cloud_space_id,parent_folder_id,name) WHERE status='active' AND parent_folder_id IS NOT NULL`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_cloud_folders_root_active_name ON cloud_folders (cloud_space_id,name) WHERE status='active' AND parent_folder_id IS NULL`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_file_versions (
      id TEXT PRIMARY KEY NOT NULL, revision_id TEXT NOT NULL, file_id TEXT NOT NULL REFERENCES logical_files(id) ON DELETE CASCADE,
      object_id TEXT NOT NULL REFERENCES cloud_objects(id) ON DELETE RESTRICT, parent_version_id TEXT, version_number INTEGER NOT NULL,
      size_bytes INTEGER NOT NULL, checksum_sha256 TEXT NOT NULL, mime_type TEXT NOT NULL, origin TEXT DEFAULT 'web' NOT NULL, comment TEXT, reason TEXT DEFAULT 'upload' NOT NULL, status TEXT DEFAULT 'active' NOT NULL, metadata_json TEXT DEFAULT '{}' NOT NULL,
      created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT, created_at TEXT NOT NULL,
      UNIQUE(file_id,version_number), UNIQUE(revision_id)
    )`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_file_versions_file_created ON cloud_file_versions (file_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_sync_operations (id TEXT PRIMARY KEY NOT NULL,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,client_id TEXT NOT NULL,idempotency_key TEXT NOT NULL,operation TEXT NOT NULL,resource_id TEXT NOT NULL,expected_version INTEGER NOT NULL,status TEXT NOT NULL,result_json TEXT,error_code TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(cloud_space_id,client_id,idempotency_key))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_sync_space_created ON cloud_sync_operations (cloud_space_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_change_feed (sequence INTEGER PRIMARY KEY AUTOINCREMENT,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,file_id TEXT NOT NULL REFERENCES logical_files(id) ON DELETE CASCADE,change_type TEXT NOT NULL,revision_id TEXT,logical_version INTEGER NOT NULL,checksum_sha256 TEXT NOT NULL,payload_json TEXT DEFAULT '{}' NOT NULL,occurred_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_change_feed_space_sequence ON cloud_change_feed (cloud_space_id,sequence)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_change_feed_file_sequence ON cloud_change_feed (file_id,sequence)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_sync_cursors (token TEXT PRIMARY KEY NOT NULL,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,client_id TEXT NOT NULL,last_sequence INTEGER NOT NULL,created_at TEXT NOT NULL,last_used_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_sync_cursors_scope ON cloud_sync_cursors (cloud_space_id,user_id,client_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_sync_states (cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,client_id TEXT NOT NULL,file_id TEXT NOT NULL REFERENCES logical_files(id) ON DELETE CASCADE,state TEXT DEFAULT 'UNKNOWN' NOT NULL,revision_id TEXT,checksum_sha256 TEXT,last_sequence INTEGER DEFAULT 0 NOT NULL,last_error_code TEXT,attempt_count INTEGER DEFAULT 0 NOT NULL,next_retry_at TEXT,updated_at TEXT NOT NULL,UNIQUE(cloud_space_id,user_id,client_id,file_id))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_sync_states_scope_updated ON cloud_sync_states (cloud_space_id,user_id,client_id,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_sync_conflicts (id TEXT PRIMARY KEY NOT NULL,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,client_id TEXT NOT NULL,file_id TEXT NOT NULL REFERENCES logical_files(id) ON DELETE CASCADE,expected_revision TEXT,current_revision TEXT,state TEXT DEFAULT 'open' NOT NULL,strategy TEXT,created_at TEXT NOT NULL,resolved_at TEXT)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_sync_conflicts_scope_state ON cloud_sync_conflicts (cloud_space_id,user_id,state,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_sync_conflicts_file ON cloud_sync_conflicts (file_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_integrity_checks (id TEXT PRIMARY KEY NOT NULL,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,checked_objects INTEGER NOT NULL,missing_objects INTEGER NOT NULL,mismatched_objects INTEGER NOT NULL,status TEXT NOT NULL,details_json TEXT NOT NULL,created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_integrity_space_created ON cloud_integrity_checks (cloud_space_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cloud_shares (id TEXT PRIMARY KEY NOT NULL,cloud_space_id TEXT NOT NULL REFERENCES cloud_spaces(id) ON DELETE CASCADE,resource_type TEXT NOT NULL,resource_id TEXT NOT NULL,grantee_type TEXT NOT NULL,grantee_id TEXT NOT NULL,permission TEXT NOT NULL,effect TEXT DEFAULT 'allow' NOT NULL,inherit INTEGER DEFAULT 1 NOT NULL,status TEXT DEFAULT 'active' NOT NULL,source TEXT DEFAULT 'direct' NOT NULL,expires_at TEXT,revoked_at TEXT,revoked_by_user_id TEXT REFERENCES user_profiles(id) ON DELETE RESTRICT,created_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_shares_resource_active_v2 ON cloud_shares (cloud_space_id,resource_type,resource_id,status,revoked_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_shares_grantee_active_v2 ON cloud_shares (grantee_type,grantee_id,status,revoked_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_cloud_shares_creator_active ON cloud_shares (created_by_user_id,status,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_logical_files_cloud_folder_status ON logical_files (cloud_space_id,folder_id,status,updated_at)`),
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
    connection.prepare(`CREATE TABLE IF NOT EXISTS communities (
      id TEXT PRIMARY KEY NOT NULL,
      owner_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
      context_type TEXT DEFAULT 'user' NOT NULL,
      context_id TEXT NOT NULL,
      tenant_id TEXT,
      name TEXT NOT NULL,
      normalized_name TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      category_id TEXT DEFAULT 'general' NOT NULL,
      language TEXT DEFAULT 'pt-BR' NOT NULL,
      visibility TEXT DEFAULT 'private' NOT NULL,
      lifecycle_status TEXT DEFAULT 'active' NOT NULL,
      trust_status TEXT DEFAULT 'normal' NOT NULL,
      is_featured INTEGER DEFAULT 0 NOT NULL,
      featured_at TEXT,
      avatar_file_id TEXT REFERENCES logical_files(id) ON DELETE SET NULL,
      banner_file_id TEXT REFERENCES logical_files(id) ON DELETE SET NULL,
      rules_summary TEXT DEFAULT '' NOT NULL,
      metadata_json TEXT DEFAULT '{}' NOT NULL,
      platform_managed INTEGER DEFAULT 0 NOT NULL,
      version INTEGER DEFAULT 1 NOT NULL,
      archived_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_communities_slug ON communities (slug)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_communities_owner_status_updated ON communities (owner_user_id,lifecycle_status,updated_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_communities_visibility_status_updated ON communities (visibility,lifecycle_status,updated_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_communities_context_status ON communities (context_type,context_id,lifecycle_status)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_communities_category_visibility ON communities (category_id,visibility,lifecycle_status)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_communities_featured_visibility ON communities (is_featured,visibility,lifecycle_status,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_categories (id TEXT PRIMARY KEY NOT NULL,parent_id TEXT REFERENCES community_categories(id) ON DELETE RESTRICT,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,description TEXT DEFAULT '' NOT NULL,icon_ref TEXT,position INTEGER DEFAULT 0 NOT NULL,status TEXT DEFAULT 'active' NOT NULL,language TEXT DEFAULT 'pt-BR' NOT NULL,translations_json TEXT DEFAULT '{}' NOT NULL,metadata_json TEXT DEFAULT '{}' NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_categories_parent_status_position ON community_categories (parent_id,status,position)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_category_assignments (community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,category_id TEXT NOT NULL REFERENCES community_categories(id) ON DELETE RESTRICT,is_primary INTEGER DEFAULT 0 NOT NULL,created_at TEXT NOT NULL,UNIQUE(community_id,category_id))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_category_assignments_category_primary ON community_category_assignments (category_id,is_primary,community_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_tags (id TEXT PRIMARY KEY NOT NULL,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,status TEXT DEFAULT 'active' NOT NULL,language TEXT DEFAULT 'pt-BR' NOT NULL,metadata_json TEXT DEFAULT '{}' NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_tags_status_name ON community_tags (status,name)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_tag_assignments (community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,tag_id TEXT NOT NULL REFERENCES community_tags(id) ON DELETE RESTRICT,created_at TEXT NOT NULL,UNIQUE(community_id,tag_id))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_tag_assignments_tag_community ON community_tag_assignments (tag_id,community_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_directory_stats (community_id TEXT PRIMARY KEY NOT NULL REFERENCES communities(id) ON DELETE CASCADE,member_count INTEGER DEFAULT 0 NOT NULL,message_count INTEGER DEFAULT 0 NOT NULL,discussion_count INTEGER DEFAULT 0 NOT NULL,activity_score INTEGER DEFAULT 0 NOT NULL,last_activity_at TEXT,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_directory_stats_activity ON community_directory_stats (activity_score,last_activity_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_discovery_metrics (id TEXT PRIMARY KEY NOT NULL,user_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,operation TEXT NOT NULL,category_id TEXT,result_count INTEGER DEFAULT 0 NOT NULL,latency_ms INTEGER DEFAULT 0 NOT NULL,created_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_discovery_metrics_operation_created ON community_discovery_metrics (operation,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS platform_admin_assignments (user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,role TEXT DEFAULT 'taxonomy_admin' NOT NULL,status TEXT DEFAULT 'active' NOT NULL,expires_at TEXT,created_at TEXT NOT NULL)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_institutional_identities (community_id TEXT PRIMARY KEY NOT NULL REFERENCES communities(id) ON DELETE CASCADE,owner_type TEXT NOT NULL,owner_id TEXT NOT NULL,product_key TEXT,product_name TEXT,external_reference TEXT,metadata_json TEXT DEFAULT '{}' NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_institutional_owner ON community_institutional_identities (owner_type,owner_id)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_verification_records (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,trust_status TEXT NOT NULL,verification_type TEXT NOT NULL,status TEXT DEFAULT 'active' NOT NULL,verified_at TEXT NOT NULL,verified_by TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,revoked_at TEXT,revoked_by TEXT REFERENCES user_profiles(id) ON DELETE RESTRICT,reason TEXT NOT NULL,internal_reference TEXT,created_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_verification_community_status ON community_verification_records (community_id,status,verified_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_verification_trust_status ON community_verification_records (trust_status,status,verified_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_trust_metrics (id TEXT PRIMARY KEY NOT NULL,operation TEXT NOT NULL,outcome TEXT NOT NULL,trust_status TEXT,latency_ms INTEGER DEFAULT 0 NOT NULL,created_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_trust_metrics_operation_created ON community_trust_metrics (operation,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_memberships (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,status TEXT DEFAULT 'pending' NOT NULL,role TEXT DEFAULT 'member' NOT NULL,joined_at TEXT,invited_at TEXT,invited_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,approved_at TEXT,approved_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,suspended_at TEXT,banned_at TEXT,left_at TEXT,moderation_reason TEXT,metadata_json TEXT DEFAULT '{}' NOT NULL,version INTEGER DEFAULT 1 NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
    connection.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS uq_community_memberships_community_user ON community_memberships (community_id,user_id)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_memberships_community_status_role ON community_memberships (community_id,status,role)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_memberships_user_status_updated ON community_memberships (user_id,status,updated_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_invitations (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,membership_id TEXT NOT NULL REFERENCES community_memberships(id) ON DELETE CASCADE,invitee_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,invited_by_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,role TEXT DEFAULT 'member' NOT NULL,status TEXT DEFAULT 'pending' NOT NULL,expires_at TEXT NOT NULL,created_at TEXT NOT NULL,responded_at TEXT,cancelled_at TEXT)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_invitations_invitee_status_expiry ON community_invitations (invitee_user_id,status,expires_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_invitations_community_status_created ON community_invitations (community_id,status,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_moderation_history (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,actor_user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,target_user_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,action TEXT NOT NULL,reason TEXT,previous_state_json TEXT DEFAULT '{}' NOT NULL,next_state_json TEXT DEFAULT '{}' NOT NULL,occurred_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_moderation_community_occurred ON community_moderation_history (community_id,occurred_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_reports (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,reporter_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,target_type TEXT NOT NULL,target_id TEXT NOT NULL,category TEXT NOT NULL,description TEXT DEFAULT '' NOT NULL,status TEXT DEFAULT 'open' NOT NULL,created_at TEXT NOT NULL,reviewed_at TEXT,reviewed_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,resolution TEXT)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_reports_community_status_created ON community_reports (community_id,status,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_reports_reporter_created ON community_reports (reporter_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_channels (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,conversation_id TEXT NOT NULL UNIQUE REFERENCES conversations(id) ON DELETE RESTRICT,name TEXT NOT NULL,slug TEXT NOT NULL,description TEXT DEFAULT '' NOT NULL,type TEXT DEFAULT 'text' NOT NULL,visibility TEXT DEFAULT 'community' NOT NULL,position INTEGER DEFAULT 0 NOT NULL,status TEXT DEFAULT 'active' NOT NULL,created_by TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(community_id,slug))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_channels_community_status_position ON community_channels (community_id,status,position)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_discussions (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,channel_id TEXT REFERENCES community_channels(id) ON DELETE SET NULL,author_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,title TEXT NOT NULL,body TEXT NOT NULL,tags_json TEXT DEFAULT '[]' NOT NULL,status TEXT DEFAULT 'open' NOT NULL,edited_at TEXT,locked_at TEXT,pinned_at TEXT,deleted_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_discussions_community_status_pinned_created ON community_discussions (community_id,status,pinned_at,created_at)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_discussions_channel_created ON community_discussions (channel_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_discussion_replies (id TEXT PRIMARY KEY NOT NULL,discussion_id TEXT NOT NULL REFERENCES community_discussions(id) ON DELETE CASCADE,author_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,body TEXT NOT NULL,edited_at TEXT,deleted_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_replies_discussion_created ON community_discussion_replies (discussion_id,created_at)`),
    connection.prepare(`CREATE TABLE IF NOT EXISTS community_content_reactions (id TEXT PRIMARY KEY NOT NULL,community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,target_type TEXT NOT NULL,target_id TEXT NOT NULL,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,emoji TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(target_type,target_id,user_id,emoji))`),
    connection.prepare(`CREATE INDEX IF NOT EXISTS idx_community_reactions_target ON community_content_reactions (target_type,target_id)`),
  ]);
  const taxonomyNow = new Date().toISOString();
  const categories = [
    ["00000000-0000-4000-8000-000000000001", null, "general", "Conhecimento técnico", 0],
    ["00000000-0000-4000-8000-000000000010", null, "engenharia-civil", "Engenharia Civil", 10],
    ["00000000-0000-4000-8000-000000000020", null, "arquitetura", "Arquitetura", 20],
    ["00000000-0000-4000-8000-000000000030", null, "cad", "CAD", 30],
    ["00000000-0000-4000-8000-000000000040", null, "bim", "BIM", 40],
    ["00000000-0000-4000-8000-000000000050", null, "topografia", "Topografia", 50],
    ["00000000-0000-4000-8000-000000000060", null, "seguranca-do-trabalho", "Segurança do Trabalho", 60],
    ["00000000-0000-4000-8000-000000000070", null, "gestao-de-obras", "Gestão de Obras", 70],
    ["00000000-0000-4000-8000-000000000080", null, "tecnologia-construcao", "Tecnologia aplicada à construção", 80],
    ["00000000-0000-4000-8000-000000000011", "00000000-0000-4000-8000-000000000010", "estruturas", "Estruturas", 10],
    ["00000000-0000-4000-8000-000000000012", "00000000-0000-4000-8000-000000000010", "geotecnia", "Geotecnia", 20],
    ["00000000-0000-4000-8000-000000000013", "00000000-0000-4000-8000-000000000010", "saneamento", "Saneamento", 30],
    ["00000000-0000-4000-8000-000000000014", "00000000-0000-4000-8000-000000000010", "infraestrutura", "Infraestrutura", 40],
    ["00000000-0000-4000-8000-000000000015", "00000000-0000-4000-8000-000000000010", "instalacoes", "Instalações", 50],
    ["00000000-0000-4000-8000-000000000021", "00000000-0000-4000-8000-000000000020", "projeto-arquitetonico", "Projeto", 10],
    ["00000000-0000-4000-8000-000000000022", "00000000-0000-4000-8000-000000000020", "interiores", "Interiores", 20],
    ["00000000-0000-4000-8000-000000000023", "00000000-0000-4000-8000-000000000020", "paisagismo", "Paisagismo", 30],
    ["00000000-0000-4000-8000-000000000051", "00000000-0000-4000-8000-000000000050", "gnss", "GNSS", 10],
    ["00000000-0000-4000-8000-000000000052", "00000000-0000-4000-8000-000000000050", "georreferenciamento", "Georreferenciamento", 20],
    ["00000000-0000-4000-8000-000000000053", "00000000-0000-4000-8000-000000000050", "drones", "Drones", 30],
    ["00000000-0000-4000-8000-000000000054", "00000000-0000-4000-8000-000000000050", "terraplenagem", "Terraplenagem", 40],
  ] as const;
  await connection.batch(categories.map(([id,parentId,slug,name,position]) => connection.prepare("INSERT INTO community_categories (id,parent_id,slug,name,description,position,status,language,translations_json,metadata_json,created_at,updated_at) VALUES (?,?,?,?,?,?,'active','pt-BR','{}','{}',?,?) ON CONFLICT(slug) DO NOTHING").bind(id,parentId,slug,name,`Categoria evolutiva: ${name}`,position,taxonomyNow,taxonomyNow)));
  const tags = [["10000000-0000-4000-8000-000000000001","gnss","GNSS"],["10000000-0000-4000-8000-000000000002","drones","Drones"],["10000000-0000-4000-8000-000000000003","georreferenciamento","Georreferenciamento"],["10000000-0000-4000-8000-000000000004","terraplenagem","Terraplenagem"],["10000000-0000-4000-8000-000000000005","estruturas","Estruturas"],["10000000-0000-4000-8000-000000000006","bim","BIM"],["10000000-0000-4000-8000-000000000007","cad","CAD"],["10000000-0000-4000-8000-000000000008","gestao-de-obras","Gestão de Obras"],["10000000-0000-4000-8000-000000000009","nexactcad","NexactCAD"],["10000000-0000-4000-8000-000000000010","comandos","Comandos"],["10000000-0000-4000-8000-000000000011","impressao","Impressão"],["10000000-0000-4000-8000-000000000012","blocos","Blocos"]] as const;
  await connection.batch(tags.map(([id,tagSlug,name])=>connection.prepare("INSERT INTO community_tags (id,slug,name,status,language,metadata_json,created_at,updated_at) VALUES (?,?,?,'active','pt-BR','{}',?,?) ON CONFLICT(slug) DO NOTHING").bind(id,tagSlug,name,taxonomyNow,taxonomyNow)));
  const platformPrincipalId="24000000-0000-4000-8000-000000000001",cadCommunityId="24000000-0000-4000-8000-000000000024";
  await connection.batch([
    connection.prepare(`INSERT INTO user_profiles (id,nexact_subject_id,issuer,display_name,email,locale,status,last_synced_at,created_at,updated_at) VALUES (?,?,'nexact-platform','Plataforma NEXACT','platform-community@nexact.invalid','pt-BR','service',?,?,?) ON CONFLICT(id) DO NOTHING`).bind(platformPrincipalId,"platform:communities",taxonomyNow,taxonomyNow,taxonomyNow),
    connection.prepare(`INSERT INTO communities (id,owner_user_id,context_type,context_id,tenant_id,name,normalized_name,slug,description,category_id,language,visibility,lifecycle_status,trust_status,is_featured,featured_at,rules_summary,metadata_json,platform_managed,version,created_at,updated_at)
      VALUES (?,?,'platform','nexact-platform',NULL,'CAD Connect','cadconnect','cad-connect','Comunidade oficial sobre CAD e projeto técnico, aberta a profissionais, estudantes, parceiros e usuários do NexactCAD.','cad','pt-BR','public','active','official',1,?,'Respeito profissional; conteúdo relacionado a CAD; sem spam ou impersonação; respeite propriedade intelectual e utilize arquivos com responsabilidade.','{"productKey":"nexactcad","futureIntegration":{"version":true,"dnxFile":true,"command":true,"module":true,"issue":true}}',1,1,?,?) ON CONFLICT(id) DO NOTHING`).bind(cadCommunityId,platformPrincipalId,taxonomyNow,taxonomyNow,taxonomyNow),
    connection.prepare(`INSERT INTO community_institutional_identities (community_id,owner_type,owner_id,product_key,product_name,external_reference,metadata_json,created_at,updated_at) VALUES (?,'platform','nexact','nexactcad','NexactCAD','ecosystem:nexactcad','{}',?,?) ON CONFLICT(community_id) DO NOTHING`).bind(cadCommunityId,taxonomyNow,taxonomyNow),
    connection.prepare(`INSERT INTO community_verification_records (id,community_id,trust_status,verification_type,status,verified_at,verified_by,reason,internal_reference,created_at) VALUES ('24000000-0000-4000-8000-000000000025',?,'official','nexact_platform','active',?,?,'Provisionamento oficial aprovado pela Plataforma NEXACT','NEX-CON-24',?) ON CONFLICT(id) DO NOTHING`).bind(cadCommunityId,taxonomyNow,platformPrincipalId,taxonomyNow),
    connection.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) SELECT '24000000-0000-4000-8000-000000000026',?,'community.official.provisioned','community',?,'success','NEX-CON-24','platform-bootstrap','{"trustStatus":"official","slug":"cad-connect"}',? WHERE NOT EXISTS (SELECT 1 FROM audit_events WHERE action='community.official.provisioned' AND resource_id=?)`).bind(platformPrincipalId,cadCommunityId,taxonomyNow,cadCommunityId),
  ]);
  await connection.batch([
    connection.prepare(`INSERT INTO community_category_assignments (community_id,category_id,is_primary,created_at) VALUES (?,'00000000-0000-4000-8000-000000000030',1,?) ON CONFLICT(community_id,category_id) DO NOTHING`).bind(cadCommunityId,taxonomyNow),
    ...["10000000-0000-4000-8000-000000000007","10000000-0000-4000-8000-000000000009","10000000-0000-4000-8000-000000000010","10000000-0000-4000-8000-000000000011","10000000-0000-4000-8000-000000000012"].map(tagId=>connection.prepare("INSERT INTO community_tag_assignments (community_id,tag_id,created_at) VALUES (?,?,?) ON CONFLICT(community_id,tag_id) DO NOTHING").bind(cadCommunityId,tagId,taxonomyNow)),
  ]);
  const cadChannels=[["anuncios","anúncios","Atualizações oficiais da Plataforma NEXACT e do ecossistema CAD.","announcement",0],["geral","geral","Conversas gerais sobre CAD e projeto técnico.","text",10],["duvidas","dúvidas","Perguntas técnicas e colaboração entre participantes.","text",20],["comandos","comandos","Comandos, fluxos e produtividade em CAD.","text",30],["bugs","bugs","Relatos comunitários; não substitui o suporte ou issue tracker formal.","text",40],["sugestoes","sugestões","Ideias para debate; publicação não implica compromisso de roadmap.","text",50]] as const;
  await connection.batch(cadChannels.flatMap(([slug,name,description,type,position])=>{
    const conversationId=`cad-connect-${slug}`,channelId=`cad-connect-channel-${slug}`;
    return [connection.prepare("INSERT INTO conversations (id,kind,direct_key,created_by,status,created_at,updated_at) VALUES (?,'community_channel',?,?,'active',?,?) ON CONFLICT(direct_key) DO NOTHING").bind(conversationId,`community:${cadCommunityId}:${slug}`,platformPrincipalId,taxonomyNow,taxonomyNow),connection.prepare("INSERT INTO community_channels (id,community_id,conversation_id,name,slug,description,type,visibility,position,status,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'community',?,'active',?,?,?) ON CONFLICT(community_id,slug) DO NOTHING").bind(channelId,cadCommunityId,conversationId,name,slug,description,type,position,platformPrincipalId,taxonomyNow,taxonomyNow)];
  }));
  await connection.batch([
    connection.prepare(`INSERT INTO community_category_assignments (community_id,category_id,is_primary,created_at) SELECT c.id,COALESCE((SELECT cc.id FROM community_categories cc WHERE cc.slug=CASE c.category_id WHEN 'engineering' THEN 'engenharia-civil' WHEN 'cad-bim' THEN 'bim' WHEN 'topography' THEN 'topografia' ELSE c.category_id END LIMIT 1),'00000000-0000-4000-8000-000000000001'),1,? FROM communities c WHERE NOT EXISTS (SELECT 1 FROM community_category_assignments a WHERE a.community_id=c.id AND a.is_primary=1)`).bind(taxonomyNow),
    connection.prepare(`INSERT INTO community_directory_stats (community_id,member_count,message_count,discussion_count,activity_score,last_activity_at,updated_at) SELECT c.id,(SELECT COUNT(*) FROM community_memberships m WHERE m.community_id=c.id AND m.status='active'),0,(SELECT COUNT(*) FROM community_discussions d WHERE d.community_id=c.id AND d.deleted_at IS NULL),0,c.updated_at,? FROM communities c WHERE 1=1 ON CONFLICT(community_id) DO NOTHING`).bind(taxonomyNow),
  ]);
  await connection.prepare(`INSERT INTO community_memberships (id,community_id,user_id,status,role,joined_at,approved_at,approved_by,metadata_json,version,created_at,updated_at)
    SELECT 'owner-'||c.id,c.id,c.owner_user_id,'active','owner',c.created_at,c.created_at,c.owner_user_id,'{}',1,c.created_at,c.updated_at FROM communities c WHERE 1=1
    ON CONFLICT(community_id,user_id) DO NOTHING`).run();
  const channelSeededAt=new Date().toISOString();
  await connection.batch([
    connection.prepare(`INSERT INTO conversations (id,kind,direct_key,created_by,status,created_at,updated_at) SELECT 'community-general-'||c.id,'community_channel','community:'||c.id||':geral',c.owner_user_id,'active',c.created_at,c.updated_at FROM communities c WHERE NOT EXISTS (SELECT 1 FROM community_channels ch WHERE ch.community_id=c.id AND ch.slug='geral') ON CONFLICT(direct_key) DO NOTHING`),
    connection.prepare(`INSERT INTO community_channels (id,community_id,conversation_id,name,slug,description,type,visibility,position,status,created_by,created_at,updated_at) SELECT 'channel-general-'||c.id,c.id,'community-general-'||c.id,'geral','geral','Canal principal da comunidade','text','community',0,'active',c.owner_user_id,?,? FROM communities c WHERE NOT EXISTS (SELECT 1 FROM community_channels ch WHERE ch.community_id=c.id AND ch.slug='geral')`).bind(channelSeededAt,channelSeededAt),
  ]);
  await connection.batch([
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_community_membership_stats_insert AFTER INSERT ON community_memberships BEGIN UPDATE community_directory_stats SET member_count=(SELECT COUNT(*) FROM community_memberships WHERE community_id=NEW.community_id AND status='active'),updated_at=CURRENT_TIMESTAMP WHERE community_id=NEW.community_id; END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_community_membership_stats_update AFTER UPDATE OF status ON community_memberships BEGIN UPDATE community_directory_stats SET member_count=(SELECT COUNT(*) FROM community_memberships WHERE community_id=NEW.community_id AND status='active'),updated_at=CURRENT_TIMESTAMP WHERE community_id=NEW.community_id; END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_community_message_stats_insert AFTER INSERT ON messages WHEN EXISTS (SELECT 1 FROM community_channels ch WHERE ch.conversation_id=NEW.conversation_id) BEGIN UPDATE community_directory_stats SET message_count=message_count+1,activity_score=activity_score+1,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=(SELECT community_id FROM community_channels WHERE conversation_id=NEW.conversation_id); END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_community_discussion_stats_insert AFTER INSERT ON community_discussions BEGIN UPDATE community_directory_stats SET discussion_count=discussion_count+1,activity_score=activity_score+5,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=NEW.community_id; END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_community_reply_stats_insert AFTER INSERT ON community_discussion_replies BEGIN UPDATE community_directory_stats SET activity_score=activity_score+2,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=(SELECT community_id FROM community_discussions WHERE id=NEW.discussion_id); END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_cloud_change_feed_insert AFTER INSERT ON logical_files BEGIN INSERT INTO cloud_change_feed (cloud_space_id,file_id,change_type,revision_id,logical_version,checksum_sha256,payload_json,occurred_at) VALUES (NEW.cloud_space_id,NEW.id,'created',NEW.current_revision_id,NEW.version,NEW.checksum_sha256,json_object('name',NEW.display_name,'folderId',NEW.folder_id,'status',NEW.status),NEW.updated_at); END`),
    connection.prepare(`CREATE TRIGGER IF NOT EXISTS trg_cloud_change_feed_update AFTER UPDATE OF display_name,folder_id,metadata_json,status,current_revision_id ON logical_files BEGIN INSERT INTO cloud_change_feed (cloud_space_id,file_id,change_type,revision_id,logical_version,checksum_sha256,payload_json,occurred_at) VALUES (NEW.cloud_space_id,NEW.id,CASE WHEN OLD.current_revision_id IS NOT NEW.current_revision_id THEN 'content_changed' WHEN OLD.status IS NOT NEW.status AND NEW.status='trashed' THEN 'trashed' WHEN OLD.status IS NOT NEW.status AND NEW.status='active' THEN 'restored' WHEN OLD.display_name IS NOT NEW.display_name THEN 'renamed' WHEN OLD.folder_id IS NOT NEW.folder_id THEN 'moved' ELSE 'metadata_changed' END,NEW.current_revision_id,NEW.version,NEW.checksum_sha256,json_object('name',NEW.display_name,'folderId',NEW.folder_id,'status',NEW.status),NEW.updated_at); END`),
  ]);
  const folderColumns=await connection.prepare("PRAGMA table_info(cloud_folders)").all<{name:string}>();
  for(const [name,definition] of [["description","TEXT"],["folder_type","TEXT DEFAULT 'standard' NOT NULL"],["metadata_json","TEXT DEFAULT '{}' NOT NULL"]] as const){
    if(!folderColumns.results.some(column=>column.name===name))await connection.prepare(`ALTER TABLE cloud_folders ADD ${name} ${definition}`).run();
  }
  const versionColumns=await connection.prepare("PRAGMA table_info(cloud_file_versions)").all<{name:string}>();
  for(const [name,definition] of [["revision_id","TEXT"],["parent_version_id","TEXT"],["origin","TEXT DEFAULT 'web' NOT NULL"],["comment","TEXT"],["status","TEXT DEFAULT 'active' NOT NULL"],["metadata_json","TEXT DEFAULT '{}' NOT NULL"]] as const){
    if(!versionColumns.results.some(column=>column.name===name))await connection.prepare(`ALTER TABLE cloud_file_versions ADD ${name} ${definition}`).run();
  }
  await connection.batch([
    connection.prepare("DROP INDEX IF EXISTS uq_logical_files_storage_key"),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_logical_files_storage_key ON logical_files (storage_key)"),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_logical_files_cloud_extension_status ON logical_files (cloud_space_id,extension,status,updated_at)"),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_logical_files_cloud_owner_status ON logical_files (cloud_space_id,owner_user_id,status,updated_at)"),
  ]);
  const migratedAt=new Date().toISOString();
  await connection.batch([
    connection.prepare(`INSERT INTO cloud_spaces (id,scope_type,scope_id,product,name,quota_bytes,used_bytes,status,version,created_at,updated_at)
      SELECT 'legacy-space-'||owner_user_id,'user',owner_user_id,'connect','Meu NEXACT Cloud',1073741824,0,'active',1,?,?
      FROM logical_files GROUP BY owner_user_id ON CONFLICT(scope_type,scope_id,product) DO NOTHING`).bind(migratedAt,migratedAt),
    connection.prepare(`INSERT INTO cloud_objects (id,cloud_space_id,provider,storage_key,size_bytes,checksum_sha256,mime_type,status,created_by_user_id,created_at,deleted_at)
      SELECT 'legacy-object-'||lf.id,cs.id,lf.storage_provider,lf.storage_key,lf.size_bytes,lf.checksum_sha256,lf.mime_type,
        CASE WHEN lf.status='active' THEN 'active' ELSE 'deleted' END,lf.owner_user_id,lf.created_at,lf.deleted_at
      FROM logical_files lf JOIN cloud_spaces cs ON cs.scope_type='user' AND cs.scope_id=lf.owner_user_id AND cs.product='connect'
      WHERE lf.current_object_id IS NULL ON CONFLICT(provider,storage_key) DO NOTHING`),
    connection.prepare(`UPDATE logical_files SET cloud_space_id=(SELECT cloud_space_id FROM cloud_objects WHERE storage_key=logical_files.storage_key),current_object_id=(SELECT id FROM cloud_objects WHERE storage_key=logical_files.storage_key) WHERE current_object_id IS NULL`),
    connection.prepare(`UPDATE cloud_spaces SET used_bytes=COALESCE((SELECT SUM(size_bytes) FROM cloud_objects WHERE cloud_space_id=cloud_spaces.id AND status='active'),0),updated_at=?`).bind(migratedAt),
    connection.prepare(`UPDATE logical_files SET metadata_json='{"classification":"internal"}' WHERE metadata_json IS NULL OR metadata_json='{}'`),
    connection.prepare(`INSERT INTO cloud_file_versions (id,revision_id,file_id,object_id,parent_version_id,version_number,size_bytes,checksum_sha256,mime_type,origin,comment,reason,status,metadata_json,created_by_user_id,created_at)
      SELECT 'initial-version-'||lf.id,'initial-revision-'||lf.id,lf.id,lf.current_object_id,NULL,1,lf.size_bytes,lf.checksum_sha256,lf.mime_type,'connect',NULL,'initial','active','{}',lf.owner_user_id,lf.created_at
      FROM logical_files lf WHERE lf.current_object_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cloud_file_versions v WHERE v.file_id=lf.id)`),
    connection.prepare(`UPDATE cloud_file_versions SET revision_id='legacy-revision-'||id WHERE revision_id IS NULL OR revision_id=''`),
    connection.prepare(`UPDATE logical_files SET current_version_id=(SELECT v.id FROM cloud_file_versions v WHERE v.file_id=logical_files.id ORDER BY v.version_number DESC LIMIT 1),current_revision_id=(SELECT v.revision_id FROM cloud_file_versions v WHERE v.file_id=logical_files.id ORDER BY v.version_number DESC LIMIT 1),content_version_number=COALESCE((SELECT MAX(v.version_number) FROM cloud_file_versions v WHERE v.file_id=logical_files.id),1) WHERE current_object_id IS NOT NULL AND (current_version_id IS NULL OR current_revision_id IS NULL)`),
  ]);
  await connection.batch([connection.prepare("CREATE UNIQUE INDEX IF NOT EXISTS uq_cloud_file_versions_revision ON cloud_file_versions (revision_id)"),connection.prepare("CREATE INDEX IF NOT EXISTS idx_cloud_file_versions_file_status_number ON cloud_file_versions (file_id,status,version_number)")]);
  const workspaceBackfillAt = new Date().toISOString();
  await connection.batch([
    connection.prepare("UPDATE workspace_contexts SET slug='workspace-'||lower(substr(replace(id,'-',''),1,12)) WHERE slug IS NULL OR slug=''"),
    connection.prepare(`INSERT INTO workspace_memberships (id,workspace_id,user_id,role,status,capabilities_json,joined_at,updated_at)
      SELECT 'owner-'||id,id,owner_user_id,'owner','active','["workspace.view","workspace.edit","workspace.archive","workspace.manage"]',created_at,?
      FROM workspace_contexts WHERE true ON CONFLICT(workspace_id,user_id) DO NOTHING`).bind(workspaceBackfillAt),
    connection.prepare(`INSERT INTO workspace_preferences (user_id,active_workspace_id,updated_at)
      SELECT owner_user_id,id,? FROM workspace_contexts w
      WHERE w.kind='personal' AND w.status!='deleted'
      ON CONFLICT(user_id) DO NOTHING`).bind(workspaceBackfillAt),
  ]);
  await connection.batch([
    connection.prepare(`CREATE TABLE IF NOT EXISTS cad_application_instances (id TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,application_id TEXT NOT NULL CHECK(application_id='nexactcad.desktop'),application_version TEXT NOT NULL,platform TEXT NOT NULL,first_seen_at TEXT NOT NULL,last_seen_at TEXT NOT NULL,status TEXT DEFAULT 'active' NOT NULL,revoked_at TEXT)`),
    connection.prepare("CREATE UNIQUE INDEX IF NOT EXISTS uq_cad_instances_id_user ON cad_application_instances(id,user_id)"),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_cad_instances_user_status ON cad_application_instances(user_id,status,last_seen_at)"),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cad_integration_sessions (id TEXT PRIMARY KEY NOT NULL,auth_session_id TEXT NOT NULL UNIQUE REFERENCES auth_sessions(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,application_instance_id TEXT NOT NULL REFERENCES cad_application_instances(id) ON DELETE RESTRICT,application_version TEXT NOT NULL,platform TEXT NOT NULL,capabilities_json TEXT DEFAULT '[]' NOT NULL,status TEXT DEFAULT 'connected' NOT NULL,created_at TEXT NOT NULL,last_seen_at TEXT NOT NULL,revoked_at TEXT,FOREIGN KEY(application_instance_id,user_id) REFERENCES cad_application_instances(id,user_id) ON DELETE RESTRICT)`),
    connection.prepare("CREATE UNIQUE INDEX IF NOT EXISTS uq_cad_sessions_auth_user ON cad_integration_sessions(auth_session_id,user_id)"),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_cad_sessions_user_status ON cad_integration_sessions(user_id,status,last_seen_at)"),
    connection.prepare(`CREATE TABLE IF NOT EXISTS cad_project_contexts (auth_session_id TEXT PRIMARY KEY NOT NULL REFERENCES cad_integration_sessions(auth_session_id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id) ON DELETE CASCADE,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,selected_at TEXT NOT NULL,revalidated_at TEXT NOT NULL,FOREIGN KEY(auth_session_id,user_id) REFERENCES cad_integration_sessions(auth_session_id,user_id) ON DELETE CASCADE)`),
    connection.prepare("CREATE INDEX IF NOT EXISTS idx_cad_project_context_user_project ON cad_project_contexts(user_id,project_id)"),
  ]);
  await connection.prepare("PRAGMA optimize").run();
}
