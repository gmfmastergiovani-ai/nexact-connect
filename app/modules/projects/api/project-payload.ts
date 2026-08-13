import { ValidationError } from "@/app/core/http/errors";
import type { CreateProjectInput, UpdateProjectInput } from "../domain/project";

const PROTECTED = new Set(["owner", "ownerUserId", "tenant", "tenantId", "organizationId", "archivedAt", "completedAt", "cloudRootFolderId", "capabilities", "version", "internalStatus"]);
const CREATE = new Set(["workspaceId", "name", "code", "description", "type", "primaryDiscipline", "relatedDisciplines", "responsibleUserId", "parentProjectId", "hierarchyType", "visibility", "language", "timezone", "startDate", "targetDate", "settings", "metadata"]);
const UPDATE = new Set([...CREATE].filter((key) => key !== "workspaceId").concat("status"));

function object(value: unknown, allowed: ReadonlySet<string>): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new ValidationError("JSON object is required");
  const input = value as Record<string, unknown>;
  const protectedFields = Object.keys(input).filter((key) => PROTECTED.has(key) || !allowed.has(key));
  if (protectedFields.length) throw new ValidationError("Protected project fields cannot be assigned", { fields: protectedFields });
  return input;
}

export function createProjectPayload(value: unknown): CreateProjectInput {
  return object(value, CREATE) as unknown as CreateProjectInput;
}

export function updateProjectPayload(value: unknown): UpdateProjectInput {
  return object(value, UPDATE) as unknown as UpdateProjectInput;
}
