CREATE TABLE `cloud_change_feed` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cloud_space_id` text NOT NULL,
	`file_id` text NOT NULL,
	`change_type` text NOT NULL,
	`revision_id` text,
	`logical_version` integer NOT NULL,
	`checksum_sha256` text NOT NULL,
	`payload_json` text DEFAULT '{}' NOT NULL,
	`occurred_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_change_feed_space_sequence` ON `cloud_change_feed` (`cloud_space_id`,`sequence`);--> statement-breakpoint
CREATE INDEX `idx_cloud_change_feed_file_sequence` ON `cloud_change_feed` (`file_id`,`sequence`);--> statement-breakpoint
CREATE TABLE `cloud_sync_conflicts` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`file_id` text NOT NULL,
	`expected_revision` text,
	`current_revision` text,
	`state` text DEFAULT 'open' NOT NULL,
	`strategy` text,
	`created_at` text NOT NULL,
	`resolved_at` text,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_sync_conflicts_scope_state` ON `cloud_sync_conflicts` (`cloud_space_id`,`user_id`,`state`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_cloud_sync_conflicts_file` ON `cloud_sync_conflicts` (`file_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cloud_sync_cursors` (
	`token` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`last_sequence` integer NOT NULL,
	`created_at` text NOT NULL,
	`last_used_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_sync_cursors_scope` ON `cloud_sync_cursors` (`cloud_space_id`,`user_id`,`client_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cloud_sync_states` (
	`cloud_space_id` text NOT NULL,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`file_id` text NOT NULL,
	`state` text DEFAULT 'UNKNOWN' NOT NULL,
	`revision_id` text,
	`checksum_sha256` text,
	`last_sequence` integer DEFAULT 0 NOT NULL,
	`last_error_code` text,
	`attempt_count` integer DEFAULT 0 NOT NULL,
	`next_retry_at` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_sync_states_scope` ON `cloud_sync_states` (`cloud_space_id`,`user_id`,`client_id`,`file_id`);--> statement-breakpoint
CREATE INDEX `idx_cloud_sync_states_scope_updated` ON `cloud_sync_states` (`cloud_space_id`,`user_id`,`client_id`,`updated_at`);
--> statement-breakpoint
CREATE TRIGGER `trg_cloud_change_feed_insert` AFTER INSERT ON `logical_files` BEGIN
  INSERT INTO `cloud_change_feed` (`cloud_space_id`,`file_id`,`change_type`,`revision_id`,`logical_version`,`checksum_sha256`,`payload_json`,`occurred_at`)
  VALUES (NEW.`cloud_space_id`,NEW.`id`,'created',NEW.`current_revision_id`,NEW.`version`,NEW.`checksum_sha256`,json_object('name',NEW.`display_name`,'folderId',NEW.`folder_id`,'status',NEW.`status`),NEW.`updated_at`);
END;
--> statement-breakpoint
CREATE TRIGGER `trg_cloud_change_feed_update` AFTER UPDATE OF `display_name`,`folder_id`,`metadata_json`,`status`,`current_revision_id` ON `logical_files` BEGIN
  INSERT INTO `cloud_change_feed` (`cloud_space_id`,`file_id`,`change_type`,`revision_id`,`logical_version`,`checksum_sha256`,`payload_json`,`occurred_at`)
  VALUES (NEW.`cloud_space_id`,NEW.`id`,CASE WHEN OLD.`current_revision_id` IS NOT NEW.`current_revision_id` THEN 'content_changed' WHEN OLD.`status` IS NOT NEW.`status` AND NEW.`status`='trashed' THEN 'trashed' WHEN OLD.`status` IS NOT NEW.`status` AND NEW.`status`='active' THEN 'restored' WHEN OLD.`display_name` IS NOT NEW.`display_name` THEN 'renamed' WHEN OLD.`folder_id` IS NOT NEW.`folder_id` THEN 'moved' ELSE 'metadata_changed' END,NEW.`current_revision_id`,NEW.`version`,NEW.`checksum_sha256`,json_object('name',NEW.`display_name`,'folderId',NEW.`folder_id`,'status',NEW.`status`),NEW.`updated_at`);
END;
