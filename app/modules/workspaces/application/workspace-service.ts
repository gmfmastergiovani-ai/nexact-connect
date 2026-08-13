import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import { WORKSPACE_TYPES, type CreateWorkspaceInput, type UpdateWorkspaceInput } from "../domain/workspace";
import type { WorkspaceRepository } from "./ports";

const MAX_OWNED_WORKSPACES = 5;
const LANGUAGE = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

function cleanText(value: string, field: string, min: number, max: number): string {
  if (typeof value !== "string") throw new ValidationError(`${field} must be text`);
  const normalized = value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (normalized.length < min || normalized.length > max) throw new ValidationError(`${field} must have ${min} to ${max} characters`);
  if (/<\/?(?:script|iframe|object|embed|style)|javascript:/i.test(normalized)) throw new ValidationError(`${field} contains unsafe markup`);
  return normalized;
}

function validTimezone(value: string): boolean {
  try { new Intl.DateTimeFormat("en", { timeZone: value }).format(); return true; } catch { return false; }
}

export class WorkspaceService {
  constructor(private readonly workspaces: WorkspaceRepository) {}

  ensurePersonal(userId: string, correlationId: string) {
    return this.workspaces.ensurePersonal(userId, correlationId);
  }

  async create(userId: string, input: CreateWorkspaceInput, correlationId: string) {
    const normalized = this.validateCreate(input);
    if (await this.workspaces.countOwnedActive(userId) >= MAX_OWNED_WORKSPACES) {
      throw new ValidationError("Workspace quota reached", { limit: MAX_OWNED_WORKSPACES });
    }
    return this.workspaces.create(userId, normalized, correlationId);
  }

  async get(workspaceId: string, userId: string) {
    const workspace = await this.workspaces.findAuthorized(workspaceId, userId);
    if (!workspace) throw new NotFoundError("Workspace");
    return workspace;
  }

  async list(userId: string, limit: number, cursor: string | undefined, correlationId: string) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new ValidationError("limit must be between 1 and 100");
    await this.workspaces.ensurePersonal(userId, correlationId);
    return this.workspaces.listAccessible(userId, limit, cursor);
  }

  async update(workspaceId: string, userId: string, input: UpdateWorkspaceInput, correlationId: string) {
    const workspace = await this.workspaces.update(workspaceId, userId, this.validateUpdate(input), correlationId);
    if (!workspace) throw new NotFoundError("Workspace");
    return workspace;
  }

  async archive(workspaceId: string, userId: string, correlationId: string) {
    const current = await this.get(workspaceId, userId);
    if (current.type === "personal") throw new ValidationError("Personal workspace cannot be archived");
    const workspace = await this.workspaces.archive(workspaceId, userId, correlationId);
    if (!workspace) throw new NotFoundError("Workspace");
    return workspace;
  }

  async select(workspaceId: string, userId: string, correlationId: string) {
    const workspace = await this.workspaces.select(workspaceId, userId, correlationId);
    if (!workspace) throw new NotFoundError("Workspace");
    return workspace;
  }

  private validateCreate(input: CreateWorkspaceInput): CreateWorkspaceInput {
    const type = input.type ?? "team";
    if (!WORKSPACE_TYPES.includes(type) || type !== "team") throw new ValidationError("Only TEAM workspaces can be created in this phase");
    return { ...input, type, ...this.common(input, true) };
  }

  private validateUpdate(input: UpdateWorkspaceInput): UpdateWorkspaceInput {
    const output = this.common(input, false) as UpdateWorkspaceInput;
    if (input.avatarUrl !== undefined) {
      if (input.avatarUrl !== null && (!/^https:\/\//.test(input.avatarUrl) || input.avatarUrl.length > 500)) throw new ValidationError("Invalid avatar URL");
      output.avatarUrl = input.avatarUrl;
    }
    if (input.settings !== undefined) {
      const allowed = new Set(["defaultProjectVisibility", "activityDigest"]);
      if (Object.keys(input.settings).some((key) => !allowed.has(key))) throw new ValidationError("Unsupported workspace setting");
      if (input.settings.defaultProjectVisibility && !["private", "organization"].includes(input.settings.defaultProjectVisibility)) throw new ValidationError("Invalid project visibility setting");
      if (input.settings.activityDigest && !["none", "daily", "weekly"].includes(input.settings.activityDigest)) throw new ValidationError("Invalid activity digest setting");
      output.settings = input.settings;
    }
    return output;
  }

  private common(input: Partial<CreateWorkspaceInput & UpdateWorkspaceInput>, creating: boolean) {
    const output: Record<string, unknown> = {};
    if (creating || input.name !== undefined) output.name = cleanText(input.name ?? "", "Workspace name", 2, 120);
    if (input.description !== undefined) output.description = input.description ? cleanText(input.description, "Workspace description", 0, 1000) : "";
    if (input.language !== undefined) {
      if (!LANGUAGE.test(input.language)) throw new ValidationError("Invalid language code");
      output.language = input.language;
    }
    if (input.timezone !== undefined) {
      if (!validTimezone(input.timezone)) throw new ValidationError("Invalid IANA timezone");
      output.timezone = input.timezone;
    }
    return output;
  }
}

