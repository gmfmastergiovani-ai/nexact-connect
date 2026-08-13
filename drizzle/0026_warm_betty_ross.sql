ALTER TABLE `projects` ADD `code` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `project_type` text DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `primary_discipline` text DEFAULT 'multidisciplinary' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `related_disciplines_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `responsible_user_id` text REFERENCES user_profiles(id);--> statement-breakpoint
ALTER TABLE `projects` ADD `timezone` text DEFAULT 'America/Sao_Paulo' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `start_date` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `target_date` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `completed_at` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `cloud_root_folder_id` text;--> statement-breakpoint
UPDATE `projects` SET `responsible_user_id`=`owner_user_id` WHERE `responsible_user_id` IS NULL;--> statement-breakpoint
UPDATE `projects` SET `timezone`=COALESCE((SELECT `timezone` FROM `workspace_contexts` WHERE `workspace_contexts`.`id`=`projects`.`workspace_id`),'America/Sao_Paulo');--> statement-breakpoint
INSERT INTO `project_memberships` (`id`,`project_id`,`user_id`,`role`,`status`,`created_at`)
SELECT 'legacy-owner-'||`id`,`id`,`owner_user_id`,'owner','active',`created_at` FROM `projects` WHERE true
ON CONFLICT(`project_id`,`user_id`) DO NOTHING;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_projects_workspace_code` ON `projects` (`workspace_id`,`code`);--> statement-breakpoint
CREATE INDEX `idx_projects_workspace_target_date` ON `projects` (`workspace_id`,`target_date`,`id`);--> statement-breakpoint
PRAGMA optimize;
