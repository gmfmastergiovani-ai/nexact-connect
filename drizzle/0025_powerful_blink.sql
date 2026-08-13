CREATE TABLE `workspace_memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`capabilities_json` text DEFAULT '[]' NOT NULL,
	`joined_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspace_contexts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_memberships_workspace_user` ON `workspace_memberships` (`workspace_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_workspace_memberships_user_status` ON `workspace_memberships` (`user_id`,`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `workspace_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`active_workspace_id` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`active_workspace_id`) REFERENCES `workspace_contexts`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
DROP INDEX `uq_workspace_contexts_owner_kind`;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `slug` text;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `description` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `avatar_url` text;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `language` text DEFAULT 'pt-BR' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `timezone` text DEFAULT 'America/Sao_Paulo' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `settings_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `metadata_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `archived_at` text;--> statement-breakpoint
ALTER TABLE `workspace_contexts` ADD `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL;--> statement-breakpoint
UPDATE `workspace_contexts` SET `slug`='workspace-'||lower(substr(replace(`id`,'-',''),1,12)) WHERE `slug` IS NULL OR `slug`='';--> statement-breakpoint
INSERT INTO `workspace_memberships` (`id`,`workspace_id`,`user_id`,`role`,`status`,`capabilities_json`,`joined_at`,`updated_at`)
SELECT 'owner-'||`id`,`id`,`owner_user_id`,'owner','active','["workspace.view","workspace.edit","workspace.archive","workspace.manage"]',`created_at`,`updated_at`
FROM `workspace_contexts` WHERE true ON CONFLICT(`workspace_id`,`user_id`) DO NOTHING;--> statement-breakpoint
INSERT INTO `workspace_preferences` (`user_id`,`active_workspace_id`,`updated_at`)
SELECT `owner_user_id`,`id`,`updated_at` FROM `workspace_contexts` WHERE `kind`='personal' AND `status`!='deleted'
ON CONFLICT(`user_id`) DO NOTHING;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_contexts_slug` ON `workspace_contexts` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_contexts_personal_owner` ON `workspace_contexts` (`owner_user_id`) WHERE `kind`='personal' AND `status`!='deleted';--> statement-breakpoint
CREATE INDEX `idx_workspace_contexts_owner_status_updated` ON `workspace_contexts` (`owner_user_id`,`status`,`updated_at`);--> statement-breakpoint
PRAGMA optimize;
