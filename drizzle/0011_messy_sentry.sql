CREATE TABLE `cloud_file_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`file_id` text NOT NULL,
	`object_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`size_bytes` integer NOT NULL,
	`checksum_sha256` text NOT NULL,
	`mime_type` text NOT NULL,
	`reason` text DEFAULT 'upload' NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`object_id`) REFERENCES `cloud_objects`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_file_versions_number` ON `cloud_file_versions` (`file_id`,`version_number`);--> statement-breakpoint
CREATE INDEX `idx_cloud_file_versions_file_created` ON `cloud_file_versions` (`file_id`,`created_at`);