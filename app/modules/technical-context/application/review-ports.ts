import type {
  TechnicalCapability,
  TechnicalPriority,
  TechnicalResourceType,
} from "../domain/technical-context";
import type {
  CreateReviewInput,
  ReviewAction,
  ReviewCycleStatus,
  ReviewStatus,
} from "../domain/technical-review";

export type ReviewAssignmentView = {
  id: string;
  reviewerId: string;
  reviewerName: string;
  role: "lead" | "reviewer";
  status: string;
  assignedAt: string;
  available: boolean;
};
export type ReviewCycleView = {
  id: string;
  sequence: number;
  status: ReviewCycleStatus;
  startedBy: string | null;
  startedByName: string | null;
  startedAt: string | null;
  completedAt: string | null;
  summary: string;
  presentedFileVersionId: string | null;
  presentedVersionNumber: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
};
export type ReviewView = {
  id: string;
  technicalContextId: string;
  technicalItemId: string;
  workspaceId: string;
  projectId: string;
  sequence: number;
  number: string;
  title: string;
  description: string;
  priority: TechnicalPriority;
  status: ReviewStatus;
  requestedBy: string;
  requestedByName: string;
  leadReviewerId: string | null;
  resourceType: TechnicalResourceType;
  resourceId: string;
  fileId: string | null;
  originalFileVersionId: string | null;
  originalVersionNumber: number | null;
  currentFileVersionId: string | null;
  currentVersionNumber: number | null;
  resourceRevisionId: string | null;
  resourceChecksum: string | null;
  resourceDisplayName: string;
  currentCycle: number;
  dueAt: string | null;
  overdue: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  capabilities: readonly TechnicalCapability[];
  assignments?: ReviewAssignmentView[];
  cycles?: ReviewCycleView[];
  history?: unknown[];
};
export type ReviewListQuery = {
  status?: string;
  reviewerId?: string;
  overdue?: boolean;
  limit: number;
  cursor?: string;
};
export interface ReviewRepository {
  list(
    contextId: string,
    userId: string,
    query: ReviewListQuery,
  ): Promise<{ reviews: ReviewView[]; nextCursor: string | null }>;
  get(id: string, userId: string): Promise<ReviewView | null>;
  create(
    contextId: string,
    userId: string,
    input: CreateReviewInput,
    correlationId: string,
  ): Promise<ReviewView | null>;
  transition(
    id: string,
    userId: string,
    input: {
      action: ReviewAction;
      reason: string | null;
      summary: string;
      expectedVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ): Promise<ReviewView | null>;
  assign(
    id: string,
    userId: string,
    input: {
      reviewerIds: string[];
      leadReviewerId: string | null;
      expectedVersion: number;
    },
    correlationId: string,
  ): Promise<ReviewView | null>;
  summary(
    projectId: string,
    userId: string,
  ): Promise<{
    awaitingMyReview: number;
    changesRequested: number;
    overdue: number;
  }>;
}
