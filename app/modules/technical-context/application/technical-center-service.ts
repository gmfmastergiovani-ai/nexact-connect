import { ValidationError } from "@/app/core/http/errors";
import type { TechnicalCenterRepository } from "./technical-center-ports";
import {
  TECHNICAL_CENTER_SCOPES,
  TECHNICAL_CENTER_SORTS,
  TECHNICAL_CENTER_VIEWS,
  type TechnicalCenterQuery,
} from "../domain/technical-center";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedTypes = new Set(["comment", "issue", "request", "review", "decision"]);
const allowedPriorities = new Set(["low", "normal", "high", "critical"]);
const allowedStatuses = new Set([
  "open", "in_progress", "answered", "resolved", "reopened", "closed", "cancelled",
  "draft", "requested", "in_review", "changes_requested", "responded", "completed",
  "approved", "approved_with_comments", "rejected", "current", "superseded",
]);

function optionalUuid(value: string | null, field: string) {
  if (!value) return undefined;
  if (!uuid.test(value)) throw new ValidationError(`Invalid ${field}`);
  return value;
}
function optionalDate(value: string | null, field: string) {
  if (!value) return undefined;
  if (!Number.isFinite(Date.parse(value))) throw new ValidationError(`Invalid ${field}`);
  return new Date(value).toISOString();
}

export class TechnicalCenterService {
  constructor(private readonly repository: TechnicalCenterRepository) {}

  parse(url: URL): TechnicalCenterQuery {
    const scope = url.searchParams.get("scope") ?? "personal";
    const view = url.searchParams.get("view") ?? "all";
    const sort = url.searchParams.get("sort") ?? "updatedAt";
    const direction = url.searchParams.get("direction") ?? "desc";
    const type = url.searchParams.get("type") || undefined;
    const status = url.searchParams.get("status") || undefined;
    const priority = url.searchParams.get("priority") || undefined;
    const limit = Number(url.searchParams.get("limit") ?? 30);
    if (!TECHNICAL_CENTER_SCOPES.includes(scope as never)) throw new ValidationError("Invalid scope");
    if (!TECHNICAL_CENTER_VIEWS.includes(view as never)) throw new ValidationError("Invalid view");
    if (!TECHNICAL_CENTER_SORTS.includes(sort as never)) throw new ValidationError("Invalid sort");
    if (direction !== "asc" && direction !== "desc") throw new ValidationError("Invalid direction");
    if (type && !allowedTypes.has(type)) throw new ValidationError("Invalid type");
    if (status && !allowedStatuses.has(status)) throw new ValidationError("Invalid status");
    if (priority && !allowedPriorities.has(priority)) throw new ValidationError("Invalid priority");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new ValidationError("Invalid limit");
    const query: TechnicalCenterQuery = {
      scope: scope as TechnicalCenterQuery["scope"],
      view: view as TechnicalCenterQuery["view"],
      sort: sort as TechnicalCenterQuery["sort"],
      direction,
      limit,
      type,
      status,
      priority,
      workspaceId: optionalUuid(url.searchParams.get("workspaceId"), "workspaceId"),
      projectId: optionalUuid(url.searchParams.get("projectId"), "projectId"),
      responsibleId: optionalUuid(url.searchParams.get("responsibleId"), "responsibleId"),
      reviewerId: optionalUuid(url.searchParams.get("reviewerId"), "reviewerId"),
      deciderId: optionalUuid(url.searchParams.get("deciderId"), "deciderId"),
      dueFrom: optionalDate(url.searchParams.get("dueFrom"), "dueFrom"),
      dueTo: optionalDate(url.searchParams.get("dueTo"), "dueTo"),
      overdue: url.searchParams.get("overdue") === "true" ? true : undefined,
      cursor: url.searchParams.get("cursor") || undefined,
    };
    if (query.scope === "workspace" && !query.workspaceId) throw new ValidationError("workspaceId is required");
    if (query.scope === "project" && !query.projectId) throw new ValidationError("projectId is required");
    return query;
  }

  get(userId: string, url: URL) {
    return this.repository.get(userId, this.parse(url));
  }
}
