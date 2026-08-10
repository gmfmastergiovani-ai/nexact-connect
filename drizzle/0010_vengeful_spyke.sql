CREATE TABLE `cloud_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`parent_folder_id` text,
	`name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`trashed_at` text,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_folders_space_parent_status` ON `cloud_folders` (`cloud_space_id`,`parent_folder_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_folders_active_name` ON `cloud_folders` (`cloud_space_id`,`parent_folder_id`,`name`) WHERE status='active' AND parent_folder_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_folders_root_active_name` ON `cloud_folders` (`cloud_space_id`,`name`) WHERE status='active' AND parent_folder_id IS NULL;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `folder_id` text;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `metadata_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `trashed_at` text;--> statement-breakpoint
CREATE INDEX `idx_logical_files_cloud_folder_status` ON `logical_files` (`cloud_space_id`,`folder_id`,`status`,`updated_at`);