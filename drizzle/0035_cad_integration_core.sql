CREATE TABLE IF NOT EXISTS `cad_application_instances` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `application_id` text NOT NULL CHECK (`application_id` = 'nexactcad.desktop'),
  `application_version` text NOT NULL,
  `platform` text NOT NULL,
  `first_seen_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `revoked_at` text
);
CREATE UNIQUE INDEX IF NOT EXISTS `uq_cad_instances_id_user` ON `cad_application_instances` (`id`,`user_id`);
CREATE INDEX IF NOT EXISTS `idx_cad_instances_user_status` ON `cad_application_instances` (`user_id`,`status`,`last_seen_at`);

CREATE TABLE IF NOT EXISTS `cad_integration_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `auth_session_id` text NOT NULL UNIQUE REFERENCES `auth_sessions`(`id`) ON DELETE CASCADE,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `application_instance_id` text NOT NULL REFERENCES `cad_application_instances`(`id`) ON DELETE RESTRICT,
  `application_version` text NOT NULL,
  `platform` text NOT NULL,
  `capabilities_json` text DEFAULT '[]' NOT NULL,
  `status` text DEFAULT 'connected' NOT NULL,
  `created_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  `revoked_at` text,
  FOREIGN KEY (`application_instance_id`,`user_id`) REFERENCES `cad_application_instances`(`id`,`user_id`) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX IF NOT EXISTS `uq_cad_sessions_auth_user` ON `cad_integration_sessions` (`auth_session_id`,`user_id`);
CREATE INDEX IF NOT EXISTS `idx_cad_sessions_user_status` ON `cad_integration_sessions` (`user_id`,`status`,`last_seen_at`);

CREATE TABLE IF NOT EXISTS `cad_project_contexts` (
  `auth_session_id` text PRIMARY KEY NOT NULL REFERENCES `cad_integration_sessions`(`auth_session_id`) ON DELETE CASCADE,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE CASCADE,
  `project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE CASCADE,
  `selected_at` text NOT NULL,
  `revalidated_at` text NOT NULL,
  FOREIGN KEY (`auth_session_id`,`user_id`) REFERENCES `cad_integration_sessions`(`auth_session_id`,`user_id`) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS `idx_cad_project_context_user_project` ON `cad_project_contexts` (`user_id`,`project_id`);
PRAGMA optimize;
