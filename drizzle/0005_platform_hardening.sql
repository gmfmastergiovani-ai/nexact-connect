CREATE TABLE `rate_limit_buckets` (
	`scope` text NOT NULL,
	`key_hash` text NOT NULL,
	`window_start` integer NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_rate_limit_bucket` ON `rate_limit_buckets` (`scope`,`key_hash`,`window_start`);--> statement-breakpoint
CREATE INDEX `idx_rate_limit_buckets_expires` ON `rate_limit_buckets` (`expires_at`);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_audit_events_no_update`
BEFORE UPDATE ON `audit_events` BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_audit_events_no_delete`
BEFORE DELETE ON `audit_events` BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
