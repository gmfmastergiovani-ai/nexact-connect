CREATE TABLE `cloud_integrity_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`checked_objects` integer NOT NULL,
	`missing_objects` integer NOT NULL,
	`mismatched_objects` integer NOT NULL,
	`status` text NOT NULL,
	`details_json` text NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_integrity_space_created` ON `cloud_integrity_checks` (`cloud_space_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cloud_sync_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`client_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`operation` text NOT NULL,
	`resource_id` text NOT NULL,
	`expected_version` integer NOT NULL,
	`status` text NOT NULL,
	`result_json` text,
	`error_code` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_sync_idempotency` ON `cloud_sync_operations` (`cloud_space_id`,`client_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `idx_cloud_sync_space_created` ON `cloud_sync_operations` (`cloud_space_id`,`created_at`);