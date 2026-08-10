CREATE TABLE `cloud_shares` (
	`id` text PRIMARY KEY NOT NULL,
	`cloud_space_id` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`grantee_type` text NOT NULL,
	`grantee_id` text NOT NULL,
	`permission` text NOT NULL,
	`expires_at` text,
	`revoked_at` text,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`cloud_space_id`) REFERENCES `cloud_spaces`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_cloud_shares_resource_active` ON `cloud_shares` (`cloud_space_id`,`resource_type`,`resource_id`,`revoked_at`);--> statement-breakpoint
CREATE INDEX `idx_cloud_shares_grantee_active` ON `cloud_shares` (`grantee_type`,`grantee_id`,`revoked_at`);