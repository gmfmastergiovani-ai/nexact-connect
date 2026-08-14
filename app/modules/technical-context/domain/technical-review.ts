import type {
  TechnicalPriority,
  TechnicalResourceType,
} from "./technical-context";

export const REVIEW_STATUSES = [
  "draft",
  "requested",
  "in_review",
  "changes_requested",
  "responded",
  "completed",
  "reopened",
  "cancelled",
] as const;
export const REVIEW_CYCLE_STATUSES = [
  "open",
  "in_review",
  "waiting_response",
  "completed",
] as const;
export const REVIEW_ACTIONS = [
  "request",
  "start",
  "request_changes",
  "respond",
  "complete",
  "reopen",
  "cancel",
] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export type ReviewCycleStatus = (typeof REVIEW_CYCLE_STATUSES)[number];
export type ReviewAction = (typeof REVIEW_ACTIONS)[number];

const transitions: Record<
  ReviewStatus,
  Partial<Record<ReviewAction, ReviewStatus>>
> = {
  draft: { request: "requested", cancel: "cancelled" },
  requested: { start: "in_review", cancel: "cancelled" },
  in_review: {
    request_changes: "changes_requested",
    complete: "completed",
    cancel: "cancelled",
  },
  changes_requested: { respond: "responded", cancel: "cancelled" },
  responded: { start: "in_review", cancel: "cancelled" },
  completed: { reopen: "reopened" },
  reopened: { start: "in_review", cancel: "cancelled" },
  cancelled: {},
};
export function reviewTransition(from: ReviewStatus, action: ReviewAction) {
  return transitions[from][action] ?? null;
}
export function isReviewTerminal(status: ReviewStatus) {
  return status === "completed" || status === "cancelled";
}

export type ReviewResourceSnapshot = {
  resourceType: TechnicalResourceType;
  resourceId: string;
  displayName: string;
  fileId: string | null;
  fileVersionId: string | null;
  versionNumber: number | null;
  revisionId: string | null;
  checksumSha256: string | null;
};
export type CreateReviewInput = {
  title: string;
  description: string;
  priority: TechnicalPriority;
  dueAt: string | null;
  reviewerIds: string[];
  leadReviewerId: string | null;
  resourceType: TechnicalResourceType;
  resourceId: string;
  fileVersionId: string | null;
  idempotencyKey: string;
};
