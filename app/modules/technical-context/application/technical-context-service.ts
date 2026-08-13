import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";
import {
  TECHNICAL_ITEM_TYPES,
  TECHNICAL_PRIORITIES,
  TECHNICAL_RESOURCE_TYPES,
  TECHNICAL_STATUSES,
  type TechnicalPriority,
  type TechnicalStatus,
} from "../domain/technical-context";
import type { CreateTechnicalItem, TechnicalContextRepository } from "./ports";
const unsafe = /<\/?(?:script|iframe|object|embed|style)|javascript:/i;
function clean(value: unknown, field: string, min: number, max: number) {
  if (typeof value !== "string")
    throw new ValidationError(`${field} must be text`);
  const normalized = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    normalized.length < min ||
    normalized.length > max ||
    unsafe.test(normalized)
  )
    throw new ValidationError(`Invalid ${field}`);
  return normalized;
}
function keys(input: Record<string, unknown>, allowed: readonly string[]) {
  const extra = Object.keys(input).filter((key) => !allowed.includes(key));
  if (extra.length)
    throw new ValidationError("Unsupported or protected fields", {
      fields: extra,
    });
}
function due(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    throw new ValidationError("Invalid dueAt");
  return new Date(value).toISOString();
}
export class TechnicalContextService {
  constructor(private readonly repository: TechnicalContextRepository,private readonly events?:EventPublisherPort) {}
  capabilities(projectId: string, userId: string) {
    return this.repository.capabilities(projectId, userId);
  }
  listContexts(projectId: string, userId: string) {
    return this.repository.listContexts(projectId, userId);
  }
  async createContext(
    projectId: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
  ) {
    keys(raw, ["name", "description"]);
    const result = await this.repository.createContext(
      projectId,
      userId,
      {
        name: clean(raw.name, "name", 2, 100),
        description: raw.description
          ? clean(raw.description, "description", 0, 1000)
          : "",
      },
      correlationId,
    );
    if (!result) throw new NotFoundError("Project");
    return result;
  }
  async getContext(id: string, userId: string) {
    const result = await this.repository.getContext(id, userId);
    if (!result) throw new NotFoundError("Technical context");
    return result;
  }
  async archiveContext(id: string, userId: string, correlationId: string) {
    const result = await this.repository.archiveContext(
      id,
      userId,
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical context");
    return result;
  }
  listItems(
    contextId: string,
    userId: string,
    query: {
      type?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      sort: string;
      direction: "asc" | "desc";
      limit: number;
      cursor?: string;
    },
  ) {
    if (
      (query.type && !TECHNICAL_ITEM_TYPES.includes(query.type as never)) ||
      (query.status && !TECHNICAL_STATUSES.includes(query.status as never)) ||
      (query.priority &&
        !TECHNICAL_PRIORITIES.includes(query.priority as never)) ||
      !["updated", "created", "due", "priority"].includes(query.sort) ||
      !["asc", "desc"].includes(query.direction) ||
      !Number.isInteger(query.limit) ||
      query.limit < 1 ||
      query.limit > 100
    )
      throw new ValidationError("Invalid technical item filters");
    return this.repository.listItems(contextId, userId, query);
  }
  async createItem(
    contextId: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
    idempotencyKey?: string | null,
  ) {
    keys(raw, [
      "type",
      "title",
      "description",
      "priority",
      "assigneeId",
      "dueAt",
      "resourceType",
      "resourceId",
    ]);
    if (
      !TECHNICAL_ITEM_TYPES.includes(raw.type as never) ||
      !TECHNICAL_PRIORITIES.includes(raw.priority as never) ||
      !TECHNICAL_RESOURCE_TYPES.includes(raw.resourceType as never) ||
      typeof raw.resourceId !== "string"
    )
      throw new ValidationError("Invalid technical item classification");
    const key = idempotencyKey?.trim() || undefined;
    if (key && !/^[A-Za-z0-9._:-]{8,120}$/.test(key))
      throw new ValidationError("Invalid idempotency key");
    const input: CreateTechnicalItem = {
      type: raw.type as never,
      title: clean(raw.title, "title", 3, 180),
      description: raw.description
        ? clean(raw.description, "description", 0, 8000)
        : "",
      priority: raw.priority as never,
      assigneeId:
        typeof raw.assigneeId === "string" && raw.assigneeId
          ? raw.assigneeId
          : null,
      dueAt: due(raw.dueAt),
      resourceType: raw.resourceType as never,
      resourceId: raw.resourceId,
      idempotencyKey: key,
    };
    const result = await this.repository.createItem(
      contextId,
      userId,
      input,
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical context");
    if(input.assigneeId)await this.events?.publish(event({id:`TechnicalItemAssigned:${result.id}:${result.version}`,type:"TechnicalItemAssigned",aggregateId:result.id,actorUserId:userId,targetUserId:input.assigneeId,correlationId,contextType:"project",contextId:result.projectId,metadata:{number:result.number}}));
    return result;
  }
  async getItem(id: string, userId: string) {
    const result = await this.repository.getItem(id, userId);
    if (!result) throw new NotFoundError("Technical item");
    return result;
  }
  async updateItem(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
  ) {
    keys(raw, [
      "title",
      "description",
      "priority",
      "assigneeId",
      "dueAt",
      "expectedVersion",
    ]);
    const input: {
      title?: string;
      description?: string;
      priority?: TechnicalPriority;
      assigneeId?: string | null;
      dueAt?: string | null;
      expectedVersion?: number;
    } = {};
    if (raw.title !== undefined)
      input.title = clean(raw.title, "title", 3, 180);
    if (raw.description !== undefined)
      input.description = raw.description
        ? clean(raw.description, "description", 0, 8000)
        : "";
    if (raw.priority !== undefined) {
      if (!TECHNICAL_PRIORITIES.includes(raw.priority as never))
        throw new ValidationError("Invalid priority");
      input.priority = raw.priority as TechnicalPriority;
    }
    if (raw.assigneeId !== undefined)
      input.assigneeId =
        typeof raw.assigneeId === "string" && raw.assigneeId
          ? raw.assigneeId
          : null;
    if (raw.dueAt !== undefined) input.dueAt = due(raw.dueAt);
    if (raw.expectedVersion !== undefined) {
      if (!Number.isInteger(raw.expectedVersion))
        throw new ValidationError("Invalid expectedVersion");
      input.expectedVersion = Number(raw.expectedVersion);
    }
    const result = await this.repository.updateItem(
      id,
      userId,
      input,
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical item");
    if(input.assigneeId)await this.events?.publish(event({id:`TechnicalItemAssigned:${result.id}:${result.version}`,type:"TechnicalItemAssigned",aggregateId:result.id,actorUserId:userId,targetUserId:input.assigneeId,correlationId,contextType:"project",contextId:result.projectId,metadata:{number:result.number}}));
    return result;
  }
  async transitionItem(
    id: string,
    userId: string,
    raw: Record<string, unknown>,
    correlationId: string,
  ) {
    keys(raw, ["status", "reason", "expectedVersion"]);
    if (!TECHNICAL_STATUSES.includes(raw.status as never))
      throw new ValidationError("Invalid status");
    const result = await this.repository.transitionItem(
      id,
      userId,
      raw.status as TechnicalStatus,
      raw.reason ? clean(raw.reason, "reason", 2, 500) : null,
      Number.isInteger(raw.expectedVersion)
        ? Number(raw.expectedVersion)
        : undefined,
      correlationId,
    );
    if (!result) throw new NotFoundError("Technical item");
    return result;
  }
  async archiveItem(id: string, userId: string, correlationId: string) {
    const result = await this.repository.archiveItem(id, userId, correlationId);
    if (!result) throw new NotFoundError("Technical item");
    return result;
  }
}
