CREATE TABLE IF NOT EXISTS `cad_cloud_bindings` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `application_instance_id` text NOT NULL REFERENCES `cad_application_instances`(`id`) ON DELETE RESTRICT,
  `local_file_identity` text NOT NULL,
  `workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE CASCADE,
  `project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE CASCADE,
  `cloud_file_id` text NOT NULL REFERENCES `logical_files`(`id`) ON DELETE RESTRICT,
  `base_version_id` text NOT NULL REFERENCES `cloud_file_versions`(`id`) ON DELETE RESTRICT,
  `base_revision_id` text NOT NULL,
  `base_checksum_sha256` text NOT NULL,
  `state` text DEFAULT 'SYNCED' NOT NULL CHECK (`state` IN ('LOCAL_ONLY','SYNCED','LOCAL_AHEAD','REMOTE_AHEAD','CONFLICT','SYNCING','ERROR')),
  `status` text DEFAULT 'active' NOT NULL CHECK (`status` IN ('active','revoked')),
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  UNIQUE (`user_id`,`application_instance_id`,`local_file_identity`),
  FOREIGN KEY (`application_instance_id`,`user_id`) REFERENCES `cad_application_instances`(`id`,`user_id`) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS `idx_cad_cloud_binding_project` ON `cad_cloud_bindings` (`project_id`,`cloud_file_id`);
CREATE INDEX IF NOT EXISTS `idx_cad_cloud_binding_user_state` ON `cad_cloud_bindings` (`user_id`,`state`,`updated_at`);
CREATE TABLE IF NOT EXISTS `cad_cloud_publications` (
  `id` text PRIMARY KEY NOT NULL,
  `binding_id` text NOT NULL REFERENCES `cad_cloud_bindings`(`id`) ON DELETE CASCADE,
  `user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE CASCADE,
  `idempotency_key` text NOT NULL,
  `request_checksum_sha256` text NOT NULL,
  `version_id` text NOT NULL REFERENCES `cloud_file_versions`(`id`) ON DELETE RESTRICT,
  `revision_id` text NOT NULL,
  `status` text DEFAULT 'completed' NOT NULL,
  `created_at` text NOT NULL,
  UNIQUE (`binding_id`,`idempotency_key`)
);
CREATE INDEX IF NOT EXISTS `idx_cad_cloud_publication_user` ON `cad_cloud_publications` (`user_id`,`created_at`);
PRAGMA optimize;
