ALTER TABLE `cloud_folders` ADD `description` text;--> statement-breakpoint
ALTER TABLE `cloud_folders` ADD `folder_type` text DEFAULT 'standard' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_folders` ADD `metadata_json` text DEFAULT '{}' NOT NULL;