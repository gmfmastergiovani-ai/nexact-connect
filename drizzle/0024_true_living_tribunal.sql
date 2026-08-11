CREATE TABLE `community_institutional_identities` (
	`community_id` text PRIMARY KEY NOT NULL,
	`owner_type` text NOT NULL,
	`owner_id` text NOT NULL,
	`product_key` text,
	`product_name` text,
	`external_reference` text,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_community_institutional_owner` ON `community_institutional_identities` (`owner_type`,`owner_id`);--> statement-breakpoint
CREATE TABLE `community_trust_metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`operation` text NOT NULL,
	`outcome` text NOT NULL,
	`trust_status` text,
	`latency_ms` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_community_trust_metrics_operation_created` ON `community_trust_metrics` (`operation`,`created_at`);--> statement-breakpoint
CREATE TABLE `community_verification_records` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`trust_status` text NOT NULL,
	`verification_type` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`verified_at` text NOT NULL,
	`verified_by` text NOT NULL,
	`revoked_at` text,
	`revoked_by` text,
	`reason` text NOT NULL,
	`internal_reference` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`verified_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`revoked_by`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_community_verification_community_status` ON `community_verification_records` (`community_id`,`status`,`verified_at`);--> statement-breakpoint
CREATE INDEX `idx_community_verification_trust_status` ON `community_verification_records` (`trust_status`,`status`,`verified_at`);
--> statement-breakpoint
PRAGMA optimize;
