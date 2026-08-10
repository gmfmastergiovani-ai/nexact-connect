CREATE TABLE `file_links` (
	`id` text PRIMARY KEY NOT NULL,
	`file_id` text NOT NULL,
	`context_type` text NOT NULL,
	`context_id` text NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_file_links_file_context` ON `file_links` (`file_id`,`context_type`,`context_id`);--> statement-breakpoint
CREATE INDEX `idx_file_links_context_created` ON `file_links` (`context_type`,`context_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `logical_files` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_user_id` text NOT NULL,
	`original_name` text NOT NULL,
	`display_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`extension` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`checksum_sha256` text NOT NULL,
	`storage_provider` text DEFAULT 'r2' NOT NULL,
	`storage_key` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`owner_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_logical_files_storage_key` ON `logical_files` (`storage_key`);--> statement-breakpoint
CREATE INDEX `idx_logical_files_owner_status_created` ON `logical_files` (`owner_user_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_logical_files_checksum` ON `logical_files` (`checksum_sha256`);