ALTER TABLE `technical_items` ADD COLUMN `is_blocking` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TABLE `technical_decision_counters` (`technical_context_id` text PRIMARY KEY NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`next_number` integer DEFAULT 1 NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `technical_decisions` (`id` text PRIMARY KEY NOT NULL,`technical_context_id` text NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`review_id` text NOT NULL REFERENCES `technical_reviews`(`id`) ON DELETE restrict,`review_cycle_id` text REFERENCES `technical_review_cycles`(`id`) ON DELETE restrict,`workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE cascade,`project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE cascade,`sequence` integer NOT NULL,`number` text NOT NULL,`decision_type` text NOT NULL,`decided_by` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`decided_at` text NOT NULL,`rationale` text DEFAULT '' NOT NULL,`status` text DEFAULT 'current' NOT NULL,`supersedes_decision_id` text REFERENCES `technical_decisions`(`id`) ON DELETE restrict,`resource_type` text NOT NULL,`resource_id` text NOT NULL,`file_id` text REFERENCES `logical_files`(`id`) ON DELETE restrict,`file_version_id` text REFERENCES `cloud_file_versions`(`id`) ON DELETE restrict,`version_number` integer,`resource_revision_id` text,`resource_checksum` text,`resource_display_name` text NOT NULL,`idempotency_key` text NOT NULL,`request_fingerprint` text NOT NULL,`metadata_json` text DEFAULT '{}' NOT NULL,`version` integer DEFAULT 1 NOT NULL,`created_at` text NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_decisions_context_sequence` ON `technical_decisions` (`technical_context_id`,`sequence`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_decisions_context_number` ON `technical_decisions` (`technical_context_id`,`number`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_decisions_idempotency` ON `technical_decisions` (`review_id`,`decided_by`,`idempotency_key`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_decisions_current_review` ON `technical_decisions` (`review_id`) WHERE `status`='current';
--> statement-breakpoint
CREATE INDEX `idx_technical_decisions_project_result` ON `technical_decisions` (`project_id`,`decision_type`,`decided_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_decisions_file_version` ON `technical_decisions` (`file_id`,`file_version_id`,`status`);
--> statement-breakpoint
CREATE INDEX `idx_technical_decisions_supersedes` ON `technical_decisions` (`supersedes_decision_id`);
--> statement-breakpoint
CREATE TABLE `technical_decision_operations` (`id` text PRIMARY KEY NOT NULL,`decision_id` text NOT NULL REFERENCES `technical_decisions`(`id`) ON DELETE cascade,`actor_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`operation` text NOT NULL,`idempotency_key` text NOT NULL,`request_fingerprint` text NOT NULL,`result_version` integer NOT NULL,`created_at` text NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_decision_operations_key` ON `technical_decision_operations` (`decision_id`,`actor_user_id`,`operation`,`idempotency_key`);
--> statement-breakpoint
ALTER TABLE `technical_reviews` ADD COLUMN `current_decision_id` text REFERENCES `technical_decisions`(`id`) ON DELETE set null;
--> statement-breakpoint
CREATE INDEX `idx_technical_reviews_current_decision` ON `technical_reviews` (`current_decision_id`);
--> statement-breakpoint
PRAGMA optimize;
