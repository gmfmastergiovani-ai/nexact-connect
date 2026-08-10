DROP INDEX `uq_logical_files_storage_key`;--> statement-breakpoint
CREATE INDEX `idx_logical_files_storage_key` ON `logical_files` (`storage_key`);