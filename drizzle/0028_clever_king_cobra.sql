CREATE TABLE `project_resource_bindings` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`revoked_at` text,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspace_contexts`(`id`) ON DELETE cascade,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user_profiles`(`id`) ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_project_resource_binding_type` ON `project_resource_bindings` (`project_id`,`resource_type`);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_project_resource_binding_resource` ON `project_resource_bindings` (`resource_type`,`resource_id`);
--> statement-breakpoint
CREATE INDEX `idx_project_resource_bindings_workspace` ON `project_resource_bindings` (`workspace_id`,`status`,`updated_at`);
