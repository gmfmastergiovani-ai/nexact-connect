CREATE TABLE `technical_responses` (`id` text PRIMARY KEY NOT NULL,`technical_item_id` text NOT NULL REFERENCES `technical_items`(`id`) ON DELETE cascade,`project_id` text NOT NULL REFERENCES `projects`(`id`) ON DELETE cascade,`author_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`body` text NOT NULL,`status` text DEFAULT 'active' NOT NULL,`metadata_json` text DEFAULT '{}' NOT NULL,`idempotency_key` text,`version` integer DEFAULT 1 NOT NULL,`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,`edited_at` text);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_responses_idempotency` ON `technical_responses` (`technical_item_id`,`author_user_id`,`idempotency_key`);
--> statement-breakpoint
CREATE INDEX `idx_technical_responses_item_created` ON `technical_responses` (`technical_item_id`,`created_at`);
--> statement-breakpoint
CREATE TABLE `technical_mentions` (`id` text PRIMARY KEY NOT NULL,`technical_item_id` text NOT NULL REFERENCES `technical_items`(`id`) ON DELETE cascade,`technical_response_id` text REFERENCES `technical_responses`(`id`) ON DELETE cascade,`mentioned_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE cascade,`mentioned_by_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_mentions_response_user` ON `technical_mentions` (`technical_response_id`,`mentioned_user_id`);
--> statement-breakpoint
CREATE INDEX `idx_technical_mentions_user_created` ON `technical_mentions` (`mentioned_user_id`,`created_at`);
--> statement-breakpoint
CREATE TABLE `technical_attachments` (`id` text PRIMARY KEY NOT NULL,`technical_item_id` text NOT NULL REFERENCES `technical_items`(`id`) ON DELETE cascade,`technical_response_id` text REFERENCES `technical_responses`(`id`) ON DELETE cascade,`file_id` text NOT NULL REFERENCES `logical_files`(`id`) ON DELETE cascade,`attached_by_user_id` text NOT NULL REFERENCES `user_profiles`(`id`) ON DELETE restrict,`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_attachments_scope_file` ON `technical_attachments` (`technical_item_id`,`technical_response_id`,`file_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_technical_item_attachments_file` ON `technical_attachments` (`technical_item_id`,`file_id`) WHERE `technical_response_id` IS NULL;
--> statement-breakpoint
CREATE INDEX `idx_technical_attachments_item_created` ON `technical_attachments` (`technical_item_id`,`created_at`);
