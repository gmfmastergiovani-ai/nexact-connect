CREATE TABLE `communities` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_user_id` text NOT NULL,
	`context_type` text DEFAULT 'user' NOT NULL,
	`context_id` text NOT NULL,
	`tenant_id` text,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`category_id` text DEFAULT 'general' NOT NULL,
	`language` text DEFAULT 'pt-BR' NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`lifecycle_status` text DEFAULT 'active' NOT NULL,
	`trust_status` text DEFAULT 'normal' NOT NULL,
	`avatar_file_id` text,
	`banner_file_id` text,
	`rules_summary` text DEFAULT '' NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`platform_managed` integer DEFAULT false NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`archived_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`owner_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`avatar_file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`banner_file_id`) REFERENCES `logical_files`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_communities_slug` ON `communities` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_communities_owner_status_updated` ON `communities` (`owner_user_id`,`lifecycle_status`,`updated_at`);--> statement-breakpoint
CREATE INDEX `idx_communities_visibility_status_updated` ON `communities` (`visibility`,`lifecycle_status`,`updated_at`);--> statement-breakpoint
CREATE INDEX `idx_communities_context_status` ON `communities` (`context_type`,`context_id`,`lifecycle_status`);--> statement-breakpoint
CREATE INDEX `idx_communities_category_visibility` ON `communities` (`category_id`,`visibility`,`lifecycle_status`);