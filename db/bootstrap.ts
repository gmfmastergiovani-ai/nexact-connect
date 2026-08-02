let initialization: Promise<void> | undefined;

export function ensureDatabase(connection: D1Database): Promise<void> {
  initialization ??= initialize(connection).catch((error) => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}

async function initialize(connection: D1Database): Promise<void> {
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
  ]);
  await connection.prepare("PRAGMA optimize").run();
}
