CREATE TABLE IF NOT EXISTS `cad_presence_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `cad_session_id` text NOT NULL REFERENCES `cad_integration_sessions`(`id`) ON DELETE CASCADE,
  `auth_session_id` text NOT NULL UNIQUE REFERENCES `auth_sessions`(`id`) ON DELETE CASCADE,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `application_instance_id` text NOT NULL REFERENCES `cad_application_instances`(`id`) ON DELETE CASCADE,
  `application_id` text NOT NULL CHECK (`application_id` = 'nexactcad.desktop'),
  `application_version` text NOT NULL,
  `workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE CASCADE,
  `project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE CASCADE,
  `file_id` text REFERENCES `logical_files`(`id`) ON DELETE SET NULL,
  `status` text DEFAULT 'ACTIVE_IN_PROJECT' NOT NULL CHECK (`status` IN ('ACTIVE_IN_PROJECT','OFFLINE')),
  `connected_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  `expires_at` text NOT NULL,
  `ended_at` text
);
CREATE INDEX IF NOT EXISTS `idx_cad_presence_project_expiry` ON `cad_presence_sessions` (`project_id`,`status`,`expires_at`);
CREATE INDEX IF NOT EXISTS `idx_cad_presence_file_expiry` ON `cad_presence_sessions` (`file_id`,`status`,`expires_at`) WHERE `file_id` IS NOT NULL;
CREATE INDEX IF NOT EXISTS `idx_cad_presence_user_project` ON `cad_presence_sessions` (`user_id`,`project_id`,`last_seen_at`);

CREATE TABLE IF NOT EXISTS `cad_activity_event_receipts` (
  `id` text PRIMARY KEY NOT NULL,
  `cad_session_id` text NOT NULL REFERENCES `cad_integration_sessions`(`id`) ON DELETE CASCADE,
  `actor_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE CASCADE,
  `project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE CASCADE,
  `file_id` text REFERENCES `logical_files`(`id`) ON DELETE SET NULL,
  `event_type` text NOT NULL CHECK (`event_type` IN ('cad.project.opened','cad.file.opened','cad.file.synced','cad.sync.conflict.detected')),
  `classification` text NOT NULL CHECK (`classification` IN ('EPHEMERAL','OPERATIONAL')),
  `idempotency_key` text NOT NULL,
  `request_fingerprint` text NOT NULL,
  `metadata_json` text DEFAULT '{}' NOT NULL,
  `client_occurred_at` text,
  `server_received_at` text NOT NULL,
  UNIQUE (`cad_session_id`,`idempotency_key`)
);
CREATE INDEX IF NOT EXISTS `idx_cad_activity_project_received` ON `cad_activity_event_receipts` (`project_id`,`server_received_at`);
CREATE INDEX IF NOT EXISTS `idx_cad_activity_actor_received` ON `cad_activity_event_receipts` (`actor_user_id`,`server_received_at`);
PRAGMA optimize;

