DROP INDEX `idx_cloud_shares_resource_active`;--> statement-breakpoint
DROP INDEX `idx_cloud_shares_grantee_active`;--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `effect` text DEFAULT 'allow' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `inherit` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `source` text DEFAULT 'direct' NOT NULL;--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `revoked_by_user_id` text REFERENCES user_profiles(id);--> statement-breakpoint
ALTER TABLE `cloud_shares` ADD `updated_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `cloud_shares` SET `updated_at`=`created_at`, `status`=CASE WHEN `revoked_at` IS NULL THEN 'active' ELSE 'revoked' END,
  `permission`=CASE `permission` WHEN 'view' THEN 'viewer' WHEN 'download' THEN 'viewer' WHEN 'edit' THEN 'editor' WHEN 'manage' THEN 'manager' ELSE `permission` END;--> statement-breakpoint
CREATE INDEX `idx_cloud_shares_creator_active` ON `cloud_shares` (`created_by_user_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_cloud_shares_resource_active` ON `cloud_shares` (`cloud_space_id`,`resource_type`,`resource_id`,`status`,`revoked_at`);--> statement-breakpoint
CREATE INDEX `idx_cloud_shares_grantee_active` ON `cloud_shares` (`grantee_type`,`grantee_id`,`status`,`revoked_at`);
