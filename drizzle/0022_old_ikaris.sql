CREATE TABLE `community_channels` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`type` text DEFAULT 'text' NOT NULL,
	`visibility` text DEFAULT 'community' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_channels_community_slug` ON `community_channels` (`community_id`,`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_channels_conversation` ON `community_channels` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `idx_community_channels_community_status_position` ON `community_channels` (`community_id`,`status`,`position`);--> statement-breakpoint
CREATE TABLE `community_content_reactions` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`user_id` text NOT NULL,
	`emoji` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_reactions_target_user_emoji` ON `community_content_reactions` (`target_type`,`target_id`,`user_id`,`emoji`);--> statement-breakpoint
CREATE INDEX `idx_community_reactions_target` ON `community_content_reactions` (`target_type`,`target_id`);--> statement-breakpoint
CREATE TABLE `community_discussion_replies` (
	`id` text PRIMARY KEY NOT NULL,
	`discussion_id` text NOT NULL,
	`author_id` text NOT NULL,
	`body` text NOT NULL,
	`edited_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`discussion_id`) REFERENCES `community_discussions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_community_replies_discussion_created` ON `community_discussion_replies` (`discussion_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `community_discussions` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`channel_id` text,
	`author_id` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`tags_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`edited_at` text,
	`locked_at` text,
	`pinned_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`channel_id`) REFERENCES `community_channels`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`author_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_community_discussions_community_status_pinned_created` ON `community_discussions` (`community_id`,`status`,`pinned_at`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_community_discussions_channel_created` ON `community_discussions` (`channel_id`,`created_at`);
--> statement-breakpoint
INSERT INTO conversations (id,kind,direct_key,created_by,status,created_at,updated_at)
SELECT 'community-general-'||c.id,'community_channel','community:'||c.id||':geral',c.owner_user_id,'active',c.created_at,c.updated_at
FROM communities c WHERE NOT EXISTS (SELECT 1 FROM community_channels ch WHERE ch.community_id=c.id AND ch.slug='geral')
ON CONFLICT(direct_key) DO NOTHING;
--> statement-breakpoint
INSERT INTO community_channels (id,community_id,conversation_id,name,slug,description,type,visibility,position,status,created_by,created_at,updated_at)
SELECT 'channel-general-'||c.id,c.id,'community-general-'||c.id,'geral','geral','Canal principal da comunidade','text','community',0,'active',c.owner_user_id,c.created_at,c.updated_at
FROM communities c WHERE NOT EXISTS (SELECT 1 FROM community_channels ch WHERE ch.community_id=c.id AND ch.slug='geral');
--> statement-breakpoint
PRAGMA optimize;
