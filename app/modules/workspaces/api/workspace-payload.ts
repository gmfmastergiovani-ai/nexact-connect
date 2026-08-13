import { ValidationError } from "@/app/core/http/errors";
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "../domain/workspace";

const SENSITIVE = new Set(["ownerId", "ownerUserId", "tenantId", "organizationId", "status", "internalStatus", "capabilities", "role", "archivedAt", "version"]);

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new ValidationError("JSON object is required");
  const input = value as Record<string, unknown>;
  const forbidden = Object.keys(input).filter((key) => SENSITIVE.has(key));
  if (forbidden.length) throw new ValidationError("Protected workspace fields cannot be assigned", { fields: forbidden });
  return input;
}

export function createWorkspacePayload(value: unknown): CreateWorkspaceInput {
  const input = record(value);
  return { name: input.name as string, ...(input.description !== undefined ? { description: input.description as string } : {}), ...(input.type !== undefined ? { type: input.type as CreateWorkspaceInput["type"] } : {}), ...(input.language !== undefined ? { language: input.language as string } : {}), ...(input.timezone !== undefined ? { timezone: input.timezone as string } : {}) };
}

export function updateWorkspacePayload(value: unknown): UpdateWorkspaceInput {
  const input = record(value);
  return { ...(input.name !== undefined ? { name: input.name as string } : {}), ...(input.description !== undefined ? { description: input.description as string } : {}), ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl as string | null } : {}), ...(input.language !== undefined ? { language: input.language as string } : {}), ...(input.timezone !== undefined ? { timezone: input.timezone as string } : {}), ...(input.settings !== undefined ? { settings: input.settings as UpdateWorkspaceInput["settings"] } : {}) };
}

