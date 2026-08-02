CREATE TABLE `message_receipts` (
	`message_id` text NOT NULL,
	`user_id` text NOT NULL,
	`delivered_at` text NOT NULL,
	`read_at` text,
	FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_message_receipts_message_user` ON `message_receipts` (`message_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_message_receipts_user_read` ON `message_receipts` (`user_id`,`read_at`);--> statement-breakpoint
ALTER TABLE `conversations` ADD `status` text DEFAULT 'active' NOT NULL;