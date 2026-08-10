CREATE TABLE `cloud_objects` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`provider` text NOT NULL,
	`storage_key` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`checksum_sha256` text NOT NULL,
	`mime_type` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_objects_provider_key` ON `cloud_objects` (`provider`,`storage_key`);--> statement-breakpoint
CREATE INDEX `idx_cloud_objects_space_status_created` ON `cloud_objects` (`cloud_space_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_cloud_objects_checksum` ON `cloud_objects` (`checksum_sha256`);--> statement-breakpoint
CREATE TABLE `cloud_spaces` (
	`id` text PRIMARY KEY NOT NULL,
	`scope_type` text NOT NULL,
	`scope_id` text NOT NULL,
	`product` text NOT NULL,
	`name` text NOT NULL,
	`quota_bytes` integer NOT NULL,
	`used_bytes` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_spaces_scope_product` ON `cloud_spaces` (`scope_type`,`scope_id`,`product`);--> statement-breakpoint
CREATE INDEX `idx_cloud_spaces_scope_status` ON `cloud_spaces` (`scope_type`,`scope_id`,`status`);--> statement-breakpoint
ALTER TABLE `logical_files` ADD `cloud_space_id` text;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `current_object_id` text;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `version` integer DEFAULT 1 NOT NULL;