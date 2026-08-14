import { event, type EventPublisherPort } from "@/app/core/events/domain-event";
import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import {
  DECISION_TYPES,
  rationaleRequired,
  type DecisionType,
} from "../domain/technical-decision";
import type { DecisionRepository } from "./decision-ports";

const unsafe = /<\/?(?:script|iframe|object|embed|style)|javascript:/i;
function clean(value: unknown, field: string, min: number, max: number) {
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
function exact(raw: Record<string, unknown>, allowed: readonly string[]) {
  const fields = Object.keys(raw).filter((key) => !allowed.includes(key));
  if (fields.length)
    throw new ValidationError("Unsupported or protected fields", { fields });
}
function key(value: string | null | undefined) {
  const result = value?.trim();
  if (!result || !/^[A-Za-z0-9._:-]{8,120}$/.test(result))
    throw new ValidationError("Valid Idempotency-Key is required");
  return result;
}
function type(value: unknown) {
  if (!DECISION_TYPES.includes(value as never))
    throw new ValidationError("Invalid decisionType");
  return value as DecisionType;
}
function rationale(value: unknown, decisionType: DecisionType) {
  if (
    (value === undefined || value === null || value === "") &&
    !rationaleRequired(decisionType)
  )
    return "";
  return clean(value, "rationale", 3, 8000);
}
function version(value: unknown, field: string) {
  if (!Number.isInteger(value) || Number(value) < 1)
    throw new ValidationError(`Invalid ${field}`);
  return Number(value);
}

export class DecisionService {
  constructor(
    private readonly repository: DecisionRepository,
    private readonly events?: EventPublisherPort,
  ) {}
  list(reviewId: string, userId: string) {
    return this.repository.list(reviewId, userId);
  }
  async get(id: string, userId: string) {
    const result = await this.repository.get(id, userId);
    if (!result) throw new NotFoundError("Technical decision");
    return result;
  }
  async create(
    reviewId: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    keyHeader?: string | null,
  ) {
    exact(raw, ["decisionType", "rationale", "expectedReviewVersion"]);
    const decisionType = type(raw.decisionType);
    const result = await this.repository.create(
      reviewId,
      userId,
      {
        decisionType,
        rationale: rationale(raw.rationale, decisionType),
        expectedReviewVersion: version(
          raw.expectedReviewVersion,
          "expectedReviewVersion",
        ),
        idempotencyKey: key(keyHeader),
      },
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical review");
    await this.publish(result, userId, correlationId, "issued");
    return result;
  }
  async supersede(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    keyHeader?: string | null,
  ) {
    exact(raw, [
      "decisionType",
      "rationale",
      "expectedDecisionVersion",
      "expectedReviewVersion",
    ]);
    const decisionType = type(raw.decisionType);
    const result = await this.repository.supersede(
      id,
      userId,
      {
        decisionType,
        rationale: rationale(raw.rationale, decisionType),
        expectedDecisionVersion: version(
          raw.expectedDecisionVersion,
          "expectedDecisionVersion",
        ),
        expectedReviewVersion: version(
          raw.expectedReviewVersion,
          "expectedReviewVersion",
        ),
        idempotencyKey: key(keyHeader),
      },
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical decision");
    await this.publish(result, userId, correlationId, "superseded");
    return result;
  }
  async reopen(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    keyHeader?: string | null,
  ) {
    exact(raw, ["reason", "expectedDecisionVersion", "expectedReviewVersion"]);
    const result = await this.repository.reopen(
      id,
      userId,
      {
        reason: clean(raw.reason, "reason", 3, 2000),
        expectedDecisionVersion: version(
          raw.expectedDecisionVersion,
          "expectedDecisionVersion",
        ),
        expectedReviewVersion: version(
          raw.expectedReviewVersion,
          "expectedReviewVersion",
        ),
        idempotencyKey: key(keyHeader),
      },
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical decision");
    await this.publish(result, userId, correlationId, "reopened");
    return result;
  }
  summary(projectId: string, userId: string) {
    return this.repository.summary(projectId, userId);
  }
  private publish(
    result: Awaited<ReturnType<DecisionRepository["get"]>> & {},
    userId: string,
    correlationId: string,
    operation: "issued" | "superseded" | "reopened",
  ) {
    const type =
      operation === "reopened"
        ? "TechnicalDecisionProcessReopened"
        : operation === "superseded"
          ? "TechnicalDecisionSuperseded"
          : result.decisionType === "approved"
            ? "TechnicalDecisionApproved"
            : result.decisionType === "approved_with_comments"
              ? "TechnicalDecisionApprovedWithComments"
              : "TechnicalDecisionRejected";
    return this.events?.publish(
      event({
        id: `TechnicalDecision:${operation}:${result.id}:${result.version}`,
        type,
        aggregateId: result.id,
        actorUserId: userId,
        targetUserId: undefined,
        correlationId,
        contextType: "project",
        contextId: result.projectId,
        metadata: {
          number: result.number,
          result: result.decisionType,
          version: result.versionNumber,
        },
      }),
    );
  }
}
