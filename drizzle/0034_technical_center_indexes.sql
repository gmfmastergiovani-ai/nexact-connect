CREATE INDEX IF NOT EXISTS `idx_technical_items_workspace_status_updated`
ON `technical_items` (`workspace_id`,`status`,`updated_at`);

CREATE INDEX IF NOT EXISTS `idx_technical_items_project_assignee_due`
ON `technical_items` (`project_id`,`assignee_id`,`due_at`);

CREATE INDEX IF NOT EXISTS `idx_technical_reviews_workspace_status_updated`
ON `technical_reviews` (`workspace_id`,`status`,`updated_at`);

CREATE INDEX IF NOT EXISTS `idx_technical_decisions_workspace_status_decided`
ON `technical_decisions` (`workspace_id`,`status`,`decided_at`);

CREATE INDEX IF NOT EXISTS `idx_technical_decisions_project_decider_decided`
ON `technical_decisions` (`project_id`,`decided_by`,`decided_at`);

PRAGMA optimize;
