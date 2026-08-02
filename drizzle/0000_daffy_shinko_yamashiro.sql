CREATE TABLE `audit_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text,
	`action` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text,
	`outcome` text NOT NULL,
	`correlation_id` text NOT NULL,
	`origin` text NOT NULL,
	`context_json` text DEFAULT '{}' NOT NULL,
	`occurred_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_events_actor_occurred` ON `audit_events` (`actor_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_events_action_occurred` ON `audit_events` (`action`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `auth_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_token_hash` text NOT NULL,
	`user_id` text NOT NULL,
	`device_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`expires_at` text NOT NULL,
	`last_activity_at` text NOT NULL,
	`revoked_at` text,
	`revocation_reason` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`device_id`) REFERENCES `user_devices`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_sessions_session_token_hash_unique` ON `auth_sessions` (`session_token_hash`);--> statement-breakpoint
CREATE INDEX `idx_auth_sessions_user_status` ON `auth_sessions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_auth_sessions_expires` ON `auth_sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `user_devices` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`fingerprint_hash` text NOT NULL,
	`platform` text NOT NULL,
	`client_name` text NOT NULL,
	`approximate_location` text,
	`trusted` integer DEFAULT false NOT NULL,
	`last_seen_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_user_devices_user_fingerprint` ON `user_devices` (`user_id`,`fingerprint_hash`);--> statement-breakpoint
CREATE TABLE `user_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`nexact_subject_id` text NOT NULL,
	`issuer` text NOT NULL,
	`display_name` text NOT NULL,
	`email` text NOT NULL,
	`avatar_url` text,
	`locale` text DEFAULT 'pt-BR' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`last_synced_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_user_profiles_issuer_subject` ON `user_profiles` (`issuer`,`nexact_subject_id`);