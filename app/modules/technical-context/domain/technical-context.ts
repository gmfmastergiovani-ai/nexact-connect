export const TECHNICAL_ITEM_TYPES = [
  "comment",
  "issue",
  "request",
  "review",
] as const;
export const TECHNICAL_PRIORITIES = [
  "low",
  "normal",
  "high",
  "critical",
] as const;
export const TECHNICAL_STATUSES = [
  "open",
  "in_progress",
  "answered",
  "resolved",
  "reopened",
  "closed",
  "cancelled",
] as const;
export const TECHNICAL_RESOURCE_TYPES = [
  "project",
  "file",
  "file_version",
  "folder",
] as const;
export type TechnicalItemType = (typeof TECHNICAL_ITEM_TYPES)[number];
export type TechnicalPriority = (typeof TECHNICAL_PRIORITIES)[number];
export type TechnicalStatus = (typeof TECHNICAL_STATUSES)[number];
export type TechnicalResourceType = (typeof TECHNICAL_RESOURCE_TYPES)[number];
export type TechnicalCapability =
  | "VIEW_TECHNICAL_CONTEXT"
  | "VIEW_TECHNICAL_ITEM"
  | "CREATE_TECHNICAL_ITEM"
  | "EDIT_TECHNICAL_ITEM"
  | "RESPOND_TECHNICAL_ITEM"
  | "ASSIGN_TECHNICAL_ITEM"
  | "CHANGE_PRIORITY"
  | "CHANGE_DUE_DATE"
  | "CHANGE_TECHNICAL_STATUS"
  | "RESOLVE_TECHNICAL_ITEM"
  | "REOPEN_TECHNICAL_ITEM"
  | "ARCHIVE_TECHNICAL_ITEM"
  | "VIEW_REVIEW"
  | "CREATE_REVIEW"
  | "REQUEST_REVIEW"
  | "START_REVIEW"
  | "COMMENT_REVIEW"
  | "REQUEST_CHANGES"
  | "RESPOND_REVIEW"
  | "COMPLETE_REVIEW"
  | "REOPEN_REVIEW"
  | "CANCEL_REVIEW"
  | "MANAGE_REVIEWERS"
  | "VIEW_TECHNICAL_DECISION"
  | "CREATE_TECHNICAL_DECISION"
  | "APPROVE_TECHNICAL_ITEM"
  | "APPROVE_WITH_COMMENTS"
  | "REJECT_TECHNICAL_ITEM"
  | "SUPERSEDE_TECHNICAL_DECISION"
  | "REOPEN_AFTER_DECISION";
const lifecycle: Record<
  TechnicalItemType,
  Partial<Record<TechnicalStatus, readonly TechnicalStatus[]>>
> = {
  comment: {
    open: ["resolved", "cancelled"],
    resolved: ["reopened"],
    reopened: ["resolved", "cancelled"],
    cancelled: [],
  },
  issue: {
    open: ["in_progress", "cancelled"],
    in_progress: ["answered", "resolved", "cancelled"],
    answered: ["resolved", "in_progress", "cancelled"],
    resolved: ["reopened"],
    reopened: ["in_progress", "answered", "resolved", "cancelled"],
    cancelled: [],
  },
  request: {
    open: ["in_progress", "cancelled"],
    in_progress: ["answered", "closed", "cancelled"],
    answered: ["closed", "in_progress", "cancelled"],
    closed: ["reopened"],
    reopened: ["in_progress", "answered", "closed", "cancelled"],
    cancelled: [],
  },
  review: {
    open: ["in_progress", "cancelled"],
    in_progress: ["answered", "closed", "cancelled"],
    answered: ["closed", "in_progress", "cancelled"],
    closed: ["reopened"],
    reopened: ["in_progress", "cancelled"],
    cancelled: [],
  },
};
export function canTransitionTechnicalItem(
  type: TechnicalItemType,
  from: TechnicalStatus,
  to: TechnicalStatus,
) {
  return lifecycle[type][from]?.includes(to) ?? false;
}
export function isTechnicalItemOpen(status: TechnicalStatus) {
  return !["resolved", "closed", "cancelled"].includes(status);
}
