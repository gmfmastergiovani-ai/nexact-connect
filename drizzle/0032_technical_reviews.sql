CREATE TABLE `technical_review_counters` (`technical_context_id` text PRIMARY KEY NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`next_number` integer DEFAULT 1 NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `technical_reviews` (`id` text PRIMARY KEY NOT NULL,`technical_context_id` text NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`technical_item_id` text NOT NULL REFERENCES `technical_items`(`id`) ON DELETE cascade,`workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE cascade,`project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE cascade,`sequence` integer NOT NULL,`number` text NOT NULL,`title` text NOT NULL,`description` text DEFAULT '' NOT NULL,`priority` text DEFAULT 'normal' NOT NULL,`status` text DEFAULT 'draft' NOT NULL,`requested_by` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`lead_reviewer_id` text REFERENCES `user_profiles`(`id`) ON DELETE set null,`resource_type` text NOT NULL,`resource_id` text NOT NULL,`file_id` text REFERENCES `logical_files`(`id`) ON DELETE restrict,`original_file_version_id` text REFERENCES `cloud_file_versions`(`id`) ON DELETE restrict,`original_version_number` integer,`resource_revision_id` text,`resource_checksum` text,`resource_display_name` text NOT NULL,`current_cycle` integer DEFAULT 0 NOT NULL,`due_at` text,`idempotency_key` text NOT NULL,`request_fingerprint` text NOT NULL,`metadata_json` text DEFAULT '{}' NOT NULL,`version` integer DEFAULT 1 NOT NULL,`created_at` text NOT NULL,`updated_at` text NOT NULL,`completed_at` text,`cancelled_at` text);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_reviews_context_sequence` ON `technical_reviews` (`technical_context_id`,`sequence`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_reviews_context_number` ON `technical_reviews` (`technical_context_id`,`number`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_reviews_idempotency` ON `technical_reviews` (`technical_context_id`,`requested_by`,`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `idx_technical_reviews_project_status_due` ON `technical_reviews` (`project_id`,`status`,`due_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_reviews_reviewer_status` ON `technical_reviews` (`lead_reviewer_id`,`status`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_reviews_resource` ON `technical_reviews` (`resource_type`,`resource_id`);
--> statement-breakpoint
CREATE TABLE `technical_review_assignments` (`id` text PRIMARY KEY NOT NULL,`review_id` text NOT NULL REFERENCES `technical_reviews`(`id`) ON DELETE cascade,`reviewer_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`role` text DEFAULT 'reviewer' NOT NULL,`assigned_by` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`status` text DEFAULT 'active' NOT NULL,`assigned_at` text NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_review_assignments_reviewer` ON `technical_review_assignments` (`review_id`,`reviewer_id`);
--> statement-breakpoint
CREATE INDEX `idx_technical_review_assignments_user_status` ON `technical_review_assignments` (`reviewer_id`,`status`,`updated_at`);
--> statement-breakpoint
CREATE TABLE `technical_review_cycles` (`id` text PRIMARY KEY NOT NULL,`review_id` text NOT NULL REFERENCES `technical_reviews`(`id`) ON DELETE cascade,`sequence` integer NOT NULL,`status` text DEFAULT 'open' NOT NULL,`started_by` text REFERENCES `user_profiles`(`id`) ON DELETE restrict,`started_at` text,`completed_at` text,`summary` text DEFAULT '' NOT NULL,`presented_file_version_id` text REFERENCES `cloud_file_versions`(`id`) ON DELETE restrict,`version` integer DEFAULT 1 NOT NULL,`metadata_json` text DEFAULT '{}' NOT NULL,`created_at` text NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_review_cycles_sequence` ON `technical_review_cycles` (`review_id`,`sequence`);
--> statement-breakpoint
CREATE INDEX `idx_technical_review_cycles_review_status` ON `technical_review_cycles` (`review_id`,`status`,`sequence`);
--> statement-breakpoint
CREATE TABLE `technical_review_operations` (`id` text PRIMARY KEY NOT NULL,`review_id` text NOT NULL REFERENCES `technical_reviews`(`id`) ON DELETE cascade,`actor_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`operation` text NOT NULL,`idempotency_key` text NOT NULL,`request_fingerprint` text NOT NULL,`result_version` integer NOT NULL,`created_at` text NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_review_operations_key` ON `technical_review_operations` (`review_id`,`actor_user_id`,`operation`,`idempotency_key`);
--> statement-breakpoint
ALTER TABLE `technical_items` ADD COLUMN `review_id` text REFERENCES `technical_reviews`(`id`) ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE `technical_items` ADD COLUMN `review_cycle_id` text REFERENCES `technical_review_cycles`(`id`) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `technical_responses` ADD COLUMN `review_cycle_id` text REFERENCES `technical_review_cycles`(`id`) ON DELETE set null;
--> statement-breakpoint
CREATE INDEX `idx_technical_items_review_cycle` ON `technical_items` (`review_id`,`review_cycle_id`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_responses_review_cycle` ON `technical_responses` (`review_cycle_id`,`created_at`);
--> statement-breakpoint
PRAGMA optimize;
