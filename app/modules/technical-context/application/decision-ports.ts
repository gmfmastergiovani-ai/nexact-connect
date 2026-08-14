import type { TechnicalCapability } from "../domain/technical-context";
import type {
  DecisionStatus,
  DecisionType,
} from "../domain/technical-decision";

export type DecisionView = {
  id: string;
  technicalContextId: string;
  reviewId: string;
  reviewCycleId: string | null;
  workspaceId: string;
  projectId: string;
  sequence: number;
  number: string;
  decisionType: DecisionType;
  decidedBy: string;
  decidedByName: string;
  decidedAt: string;
  rationale: string;
  status: DecisionStatus;
  supersedesDecisionId: string | null;
  supersededByDecisionId: string | null;
  resourceType: string;
  resourceId: string;
  fileId: string | null;
  fileVersionId: string | null;
  versionNumber: number | null;
  currentFileVersionId: string | null;
  currentVersionNumber: number | null;
  resourceRevisionId: string | null;
  resourceChecksum: string | null;
  resourceDisplayName: string;
  selfApproval: boolean;
  version: number;
  capabilities: readonly TechnicalCapability[];
};

export interface DecisionRepository {
  list(reviewId: string, userId: string): Promise<DecisionView[]>;
  get(id: string, userId: string): Promise<DecisionView | null>;
  create(
    reviewId: string,
    userId: string,
    input: {
      decisionType: DecisionType;
      rationale: string;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ): Promise<DecisionView | null>;
  supersede(
    decisionId: string,
    userId: string,
    input: {
      decisionType: DecisionType;
      rationale: string;
      expectedDecisionVersion: number;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ): Promise<DecisionView | null>;
  reopen(
    decisionId: string,
    userId: string,
    input: {
      reason: string;
      expectedDecisionVersion: number;
      expectedReviewVersion: number;
      idempotencyKey: string;
    },
    correlationId: string,
  ): Promise<DecisionView | null>;
  summary(
    projectId: string,
    userId: string,
  ): Promise<{
    awaitingDecision: number;
    approved: number;
    approvedWithComments: number;
    rejected: number;
    newerVersionPending: number;
  }>;
}
