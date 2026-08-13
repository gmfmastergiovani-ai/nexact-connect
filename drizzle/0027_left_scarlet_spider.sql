CREATE TABLE `project_team_participations` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`team_id` text NOT NULL,
	`role` text DEFAULT 'contributor' NOT NULL,
	`capabilities_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`added_by_user_id` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`removed_at` text,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`) REFERENCES `workspace_teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`added_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_project_team_participations_project_team` ON `project_team_participations` (`project_id`,`team_id`);--> statement-breakpoint
CREATE INDEX `idx_project_team_participations_team_status` ON `project_team_participations` (`team_id`,`status`);--> statement-breakpoint
CREATE TABLE `workspace_invitations` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`invitee_user_id` text NOT NULL,
	`invited_by_user_id` text NOT NULL,
	`role` text DEFAULT 'contributor' NOT NULL,
	`capabilities_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`expires_at` text NOT NULL,
	`responded_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspace_contexts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invitee_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_invitations_pending` ON `workspace_invitations` (`workspace_id`,`invitee_user_id`) WHERE status='pending';--> statement-breakpoint
CREATE INDEX `idx_workspace_invitations_invitee_status` ON `workspace_invitations` (`invitee_user_id`,`status`,`expires_at`);--> statement-breakpoint
CREATE TABLE `workspace_team_memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`team_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`added_by_user_id` text NOT NULL,
	`joined_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`removed_at` text,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`team_id`) REFERENCES `workspace_teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`added_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_team_memberships_team_user` ON `workspace_team_memberships` (`team_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_workspace_team_memberships_user_status` ON `workspace_team_memberships` (`user_id`,`status`);--> statement-breakpoint
CREATE TABLE `workspace_teams` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspace_contexts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workspace_teams_name` ON `workspace_teams` (`workspace_id`,`name`);--> statement-breakpoint
CREATE INDEX `idx_workspace_teams_workspace_status` ON `workspace_teams` (`workspace_id`,`status`);--> statement-breakpoint
ALTER TABLE `project_memberships` ADD `capabilities_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `project_memberships` ADD `added_by_user_id` text REFERENCES user_profiles(id);--> statement-breakpoint
ALTER TABLE `project_memberships` ADD `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL;--> statement-breakpoint
ALTER TABLE `project_memberships` ADD `removed_at` text;--> statement-breakpoint
ALTER TABLE `workspace_memberships` ADD `invited_by_user_id` text REFERENCES user_profiles(id);--> statement-breakpoint
ALTER TABLE `workspace_memberships` ADD `invited_at` text;--> statement-breakpoint
ALTER TABLE `workspace_memberships` ADD `removed_at` text;--> statement-breakpoint
ALTER TABLE `workspace_memberships` ADD `metadata_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspace_memberships` ADD `version` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
UPDATE `projects` SET `visibility`=CASE WHEN `visibility`='private' THEN 'restricted' ELSE 'workspace' END;
--> statement-breakpoint
UPDATE `workspace_memberships` SET `role`='contributor' WHERE `role`='member';
