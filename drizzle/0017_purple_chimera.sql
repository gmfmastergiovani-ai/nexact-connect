ALTER TABLE `cloud_file_versions` ADD `revision_id` text;--> statement-breakpoint
ALTER TABLE `cloud_file_versions` ADD `parent_version_id` text;--> statement-breakpoint
ALTER TABLE `cloud_file_versions` ADD `origin` text DEFAULT 'web' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_file_versions` ADD `comment` text;--> statement-breakpoint
ALTER TABLE `cloud_file_versions` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_file_versions` ADD `metadata_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `current_version_id` text;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `current_revision_id` text;--> statement-breakpoint
ALTER TABLE `logical_files` ADD `content_version_number` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
UPDATE `cloud_file_versions` SET `revision_id`='legacy-revision-'||`id` WHERE `revision_id` IS NULL;--> statement-breakpoint
UPDATE `logical_files` SET
  `current_version_id`=(SELECT v.id FROM cloud_file_versions v WHERE v.file_id=logical_files.id ORDER BY v.version_number DESC LIMIT 1),
  `current_revision_id`=(SELECT v.revision_id FROM cloud_file_versions v WHERE v.file_id=logical_files.id ORDER BY v.version_number DESC LIMIT 1),
  `content_version_number`=COALESCE((SELECT MAX(v.version_number) FROM cloud_file_versions v WHERE v.file_id=logical_files.id),1)
WHERE `current_object_id` IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_cloud_file_versions_revision` ON `cloud_file_versions` (`revision_id`);--> statement-breakpoint
CREATE INDEX `idx_cloud_file_versions_file_status_number` ON `cloud_file_versions` (`file_id`,`status`,`version_number`);
