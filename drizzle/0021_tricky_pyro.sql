CREATE TABLE `community_invitations` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`membership_id` text NOT NULL,
	`invitee_user_id` text NOT NULL,
	`invited_by_user_id` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	`responded_at` text,
	`cancelled_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`membership_id`) REFERENCES `community_memberships`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invitee_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_community_invitations_invitee_status_expiry` ON `community_invitations` (`invitee_user_id`,`status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_community_invitations_community_status_created` ON `community_invitations` (`community_id`,`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `community_memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`joined_at` text,
	`invited_at` text,
	`invited_by` text,
	`approved_at` text,
	`approved_by` text,
	`suspended_at` text,
	`banned_at` text,
	`left_at` text,
	`moderation_reason` text,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`approved_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_memberships_community_user` ON `community_memberships` (`community_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_community_memberships_community_status_role` ON `community_memberships` (`community_id`,`status`,`role`);--> statement-breakpoint
CREATE INDEX `idx_community_memberships_user_status_updated` ON `community_memberships` (`user_id`,`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `community_moderation_history` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`actor_user_id` text NOT NULL,
	`target_user_id` text,
	`action` text NOT NULL,
	`reason` text,
	`previous_state_json` text DEFAULT '{}' NOT NULL,
	`next_state_json` text DEFAULT '{}' NOT NULL,
	`occurred_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`target_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_community_moderation_community_occurred` ON `community_moderation_history` (`community_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `community_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`reporter_id` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`category` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` text NOT NULL,
	`reviewed_at` text,
	`reviewed_by` text,
	`resolution` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reporter_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reviewed_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_community_reports_community_status_created` ON `community_reports` (`community_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_community_reports_reporter_created` ON `community_reports` (`reporter_id`,`created_at`);
--> statement-breakpoint
INSERT INTO `community_memberships` (`id`,`community_id`,`user_id`,`status`,`role`,`joined_at`,`approved_at`,`approved_by`,`metadata_json`,`version`,`created_at`,`updated_at`)
SELECT 'owner-' || `id`,`id`,`owner_user_id`,'active','owner',`created_at`,`created_at`,`owner_user_id`,'{}',1,`created_at`,`updated_at` FROM `communities` WHERE 1=1
ON CONFLICT(`community_id`,`user_id`) DO NOTHING;
--> statement-breakpoint
PRAGMA optimize;
