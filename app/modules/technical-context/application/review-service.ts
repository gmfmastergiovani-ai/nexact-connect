import { event, type EventPublisherPort } from "@/app/core/events/domain-event";
import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import {
  TECHNICAL_PRIORITIES,
  TECHNICAL_RESOURCE_TYPES,
} from "../domain/technical-context";
import {
  REVIEW_ACTIONS,
  REVIEW_STATUSES,
  type CreateReviewInput,
  type ReviewAction,
} from "../domain/technical-review";
import type { ReviewRepository } from "./review-ports";

const unsafe = /<\/?(?:script|iframe|object|embed|style)|javascript:/i;
function text(value: unknown, field: string, min: number, max: number) {
  if (typeof value !== "string")
    throw new ValidationError(`${field} must be text`);
  const result = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (result.length < min || result.length > max || unsafe.test(result))
    throw new ValidationError(`Invalid ${field}`);
  return result;
}
function keys(raw: Record<string, unknown>, allowed: readonly string[]) {
  const extra = Object.keys(raw).filter((key) => !allowed.includes(key));
  if (extra.length)
    throw new ValidationError("Unsupported or protected fields", {
      fields: extra,
    });
}
function uuidList(value: unknown, max = 20) {
  if (
    !Array.isArray(value) ||
    value.length > max ||
    value.some((item) => typeof item !== "string")
  )
    throw new ValidationError("Invalid reviewerIds");
  return [...new Set(value as string[])];
}
function due(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    throw new ValidationError("Invalid dueAt");
  return new Date(value).toISOString();
}
function idempotency(value: string | null | undefined) {
  const key = value?.trim();
  if (!key || !/^[A-Za-z0-9._:-]{8,120}$/.test(key))
    throw new ValidationError("Valid Idempotency-Key is required");
  return key;
}

export class ReviewService {
  constructor(
    private readonly repository: ReviewRepository,
    private readonly events?: EventPublisherPort,
  ) {}
  list(
    contextId: string,
    userId: string,
    query: {
      status?: string;
      reviewerId?: string;
      overdue?: boolean;
      limit: number;
      cursor?: string;
    },
  ) {
    if (query.status && !REVIEW_STATUSES.includes(query.status as never))
      throw new ValidationError("Invalid review status");
    if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 100)
      throw new ValidationError("Invalid limit");
    return this.repository.list(contextId, userId, query);
  }
  async get(id: string, userId: string) {
    const review = await this.repository.get(id, userId);
    if (!review) throw new NotFoundError("Technical review");
    return review;
  }
  async create(
    contextId: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    keyHeader?: string | null,
  ) {
    keys(raw, [
      "title",
      "description",
      "priority",
      "dueAt",
      "reviewerIds",
      "leadReviewerId",
      "resourceType",
      "resourceId",
      "fileVersionId",
    ]);
    if (
      !TECHNICAL_PRIORITIES.includes(raw.priority as never) ||
      !TECHNICAL_RESOURCE_TYPES.includes(raw.resourceType as never) ||
      typeof raw.resourceId !== "string"
    )
      throw new ValidationError("Invalid review classification");
    const reviewerIds = uuidList(raw.reviewerIds);
    const lead =
      typeof raw.leadReviewerId === "string" && raw.leadReviewerId
        ? raw.leadReviewerId
        : null;
    if (lead && !reviewerIds.includes(lead))
      throw new ValidationError("leadReviewerId must be assigned");
    const input: CreateReviewInput = {
      title: text(raw.title, "title", 3, 180),
      description: raw.description
        ? text(raw.description, "description", 0, 8000)
        : "",
      priority: raw.priority as never,
      dueAt: due(raw.dueAt),
      reviewerIds,
      leadReviewerId: lead,
      resourceType: raw.resourceType as never,
      resourceId: raw.resourceId,
      fileVersionId:
        typeof raw.fileVersionId === "string" && raw.fileVersionId
          ? raw.fileVersionId
          : null,
      idempotencyKey: idempotency(keyHeader),
    };
    const result = await this.repository.create(
      contextId,
      userId,
      input,
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical context");
    return result;
  }
  async transition(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    keyHeader?: string | null,
  ) {
    keys(raw, ["action", "reason", "summary", "expectedVersion"]);
    if (
      !REVIEW_ACTIONS.includes(raw.action as never) ||
      !Number.isInteger(raw.expectedVersion)
    )
      throw new ValidationError("Invalid review transition");
    const action = raw.action as ReviewAction,
      result = await this.repository.transition(
        id,
        userId,
        {
          action,
          reason: raw.reason ? text(raw.reason, "reason", 2, 1000) : null,
          summary: raw.summary ? text(raw.summary, "summary", 0, 2000) : "",
          expectedVersion: Number(raw.expectedVersion),
          idempotencyKey: idempotency(keyHeader),
        },
        correlationId,
      );
    if (!result) throw new NotFoundError("Technical review");
    const type = {
      request: "ReviewRequested",
      start: "ReviewCycleStarted",
      request_changes: "ReviewChangesRequested",
      respond: "ReviewResponded",
      complete: "ReviewCompleted",
      reopen: "ReviewReopened",
      cancel: "ReviewCancelled",
    }[action] as
      | "ReviewRequested"
      | "ReviewCycleStarted"
      | "ReviewChangesRequested"
      | "ReviewResponded"
      | "ReviewCompleted"
      | "ReviewReopened"
      | "ReviewCancelled";
    await this.events?.publish(
      event({
        id: `TechnicalReview:${action}:${result.id}:${result.version}`,
        type,
        aggregateId: result.id,
        actorUserId: userId,
        targetUserId:
          action === "request"
            ? (result.leadReviewerId ?? undefined)
            : action === "respond"
              ? (result.leadReviewerId ?? undefined)
              : result.requestedBy,
        correlationId,
        contextType: "project",
        contextId: result.projectId,
        metadata: {
          number: result.number,
          cycle: result.currentCycle,
          status: result.status,
        },
      }),
    );
    return result;
  }
  async assign(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
  ) {
    keys(raw, ["reviewerIds", "leadReviewerId", "expectedVersion"]);
    if (!Number.isInteger(raw.expectedVersion))
      throw new ValidationError("Invalid expectedVersion");
    const reviewerIds = uuidList(raw.reviewerIds),
      lead =
        typeof raw.leadReviewerId === "string" && raw.leadReviewerId
          ? raw.leadReviewerId
          : null;
    if (lead && !reviewerIds.includes(lead))
      throw new ValidationError("leadReviewerId must be assigned");
    const result = await this.repository.assign(
      id,
      userId,
      {
        reviewerIds,
        leadReviewerId: lead,
        expectedVersion: Number(raw.expectedVersion),
      },
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical review");
    return result;
  }
  summary(projectId: string, userId: string) {
    return this.repository.summary(projectId, userId);
  }
}
