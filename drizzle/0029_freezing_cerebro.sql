CREATE TABLE `user_recent_resources` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`accessed_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspace_contexts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_user_recent_resource` ON `user_recent_resources` (`user_id`,`resource_type`,`resource_id`);--> statement-breakpoint
CREATE INDEX `idx_user_recent_workspace_accessed` ON `user_recent_resources` (`user_id`,`workspace_id`,`accessed_at`);