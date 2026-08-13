CREATE TABLE `technical_contexts` (`id` text PRIMARY KEY NOT NULL,`workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE cascade,`project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE cascade,`name` text NOT NULL,`description` text DEFAULT '' NOT NULL,`status` text DEFAULT 'active' NOT NULL,`metadata_json` text DEFAULT '{}' NOT NULL,`created_by` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`archived_at` text);
--> statement-breakpoint
CREATE INDEX `idx_technical_contexts_project_status_updated` ON `technical_contexts` (`project_id`,`status`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_contexts_workspace_status` ON `technical_contexts` (`workspace_id`,`status`);
--> statement-breakpoint
CREATE TABLE `technical_context_counters` (`technical_context_id` text PRIMARY KEY NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`next_number` integer DEFAULT 1 NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `technical_items` (`id` text PRIMARY KEY NOT NULL,`technical_context_id` text NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`workspace_id` text NOT NULL REFERENCES `workspace_contexts`(`id`) ON DELETE cascade,`project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE cascade,`sequence` integer NOT NULL,`number` text NOT NULL,`type` text NOT NULL,`title` text NOT NULL,`description` text DEFAULT '' NOT NULL,`priority` text DEFAULT 'normal' NOT NULL,`status` text DEFAULT 'open' NOT NULL,`assignee_id` text REFERENCES `user_profiles`(`id`) ON DELETE set null,`resource_type` text NOT NULL,`resource_id` text NOT NULL,`resource_label` text NOT NULL,`resource_version` integer,`due_at` text,`idempotency_key` text,`metadata_json` text DEFAULT '{}' NOT NULL,`version` integer DEFAULT 1 NOT NULL,`created_by` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`archived_at` text);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_items_context_sequence` ON `technical_items` (`technical_context_id`,`sequence`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_items_context_number` ON `technical_items` (`technical_context_id`,`number`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_items_idempotency` ON `technical_items` (`technical_context_id`,`created_by`,`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `idx_technical_items_context_status_updated` ON `technical_items` (`technical_context_id`,`status`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_items_project_status_due` ON `technical_items` (`project_id`,`status`,`due_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_items_assignee_status` ON `technical_items` (`assignee_id`,`status`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_items_reference` ON `technical_items` (`resource_type`,`resource_id`);
--> statement-breakpoint
CREATE TABLE `technical_item_history` (`id` text PRIMARY KEY NOT NULL,`technical_item_id` text REFERENCES `technical_items`(`id`) ON DELETE cascade,`technical_context_id` text NOT NULL REFERENCES `technical_contexts`(`id`) ON DELETE cascade,`actor_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`action` text NOT NULL,`from_status` text,`to_status` text,`reason` text,`changes_json` text DEFAULT '{}' NOT NULL,`occurred_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL);
--> statement-breakpoint
CREATE INDEX `idx_technical_history_item_occurred` ON `technical_item_history` (`technical_item_id`,`occurred_at`);
--> statement-breakpoint
CREATE INDEX `idx_technical_history_context_occurred` ON `technical_item_history` (`technical_context_id`,`occurred_at`);
