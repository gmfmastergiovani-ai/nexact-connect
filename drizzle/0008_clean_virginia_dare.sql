CREATE TABLE `domain_events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_type` text NOT NULL,
	`aggregate_id` text NOT NULL,
	`actor_user_id` text NOT NULL,
	`context_type` text NOT NULL,
	`context_id` text NOT NULL,
	`payload_json` text DEFAULT '{}' NOT NULL,
	`correlation_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`occurred_at` text NOT NULL,
	`processed_at` text,
	FOREIGN KEY (`actor_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_domain_events_status_occurred` ON `domain_events` (`status`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_domain_events_aggregate` ON `domain_events` (`aggregate_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `notification_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`messages` integer DEFAULT true NOT NULL,
	`groups` integer DEFAULT true NOT NULL,
	`mentions` integer DEFAULT true NOT NULL,
	`files` integer DEFAULT true NOT NULL,
	`invitations` integer DEFAULT true NOT NULL,
	`administrative` integer DEFAULT true NOT NULL,
	`in_app` integer DEFAULT true NOT NULL,
	`push` integer DEFAULT false NOT NULL,
	`email` integer DEFAULT false NOT NULL,
	`desktop` integer DEFAULT false NOT NULL,
	`mobile` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`recipient_user_id` text NOT NULL,
	`type` text NOT NULL,
	`category` text NOT NULL,
	`origin` text NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`context_type` text NOT NULL,
	`context_id` text NOT NULL,
	`href` text NOT NULL,
	`state` text DEFAULT 'created' NOT NULL,
	`priority` text DEFAULT 'normal' NOT NULL,
	`channel` text DEFAULT 'in_app' NOT NULL,
	`idempotency_key` text NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`delivered_at` text,
	`read_at` text,
	FOREIGN KEY (`event_id`) REFERENCES `domain_events`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_notifications_idempotency` ON `notifications` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `idx_notifications_recipient_created` ON `notifications` (`recipient_user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_notifications_recipient_read` ON `notifications` (`recipient_user_id`,`read_at`);