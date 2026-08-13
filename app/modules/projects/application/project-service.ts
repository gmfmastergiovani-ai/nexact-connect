import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import {
  PROJECT_DISCIPLINES, PROJECT_HIERARCHY_TYPES, PROJECT_SORTS, PROJECT_STATUSES, PROJECT_TYPES, PROJECT_VISIBILITIES,
  type CreateProjectInput, type ProjectDiscipline, type ProjectListQuery, type ProjectStatus, type UpdateProjectInput,
} from "../domain/project";
import type { ProjectRepository } from "./ports";

const LANGUAGE = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const CODE = /^[\p{L}\p{N}][\p{L}\p{N}._/-]{1,39}$/u;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const METADATA_KEYS = new Set(["client", "location", "contract", "reference", "tags"]);

function clean(value: string, field: string, min: number, max: number): string {
  if (typeof value !== "string") throw new ValidationError(`${field} must be text`);
  const normalized = value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (normalized.length < min || normalized.length > max) throw new ValidationError(`${field} must have ${min} to ${max} characters`);
  if (/<\/?(?:script|iframe|object|embed|style)|javascript:/i.test(normalized)) throw new ValidationError(`${field} contains unsafe markup`);
  return normalized;
}

function validTimezone(value: string): boolean {
  try { new Intl.DateTimeFormat("en", { timeZone: value }).format(); return true; } catch { return false; }
}

export class ProjectService {
  constructor(private readonly projects: ProjectRepository) {}

  async create(userId: string, input: CreateProjectInput, correlationId: string) {
    if (typeof input.workspaceId !== "string" || input.workspaceId.length < 8 || input.workspaceId.length > 80) throw new ValidationError("Valid workspaceId is required");
    const project = await this.projects.create(userId, { ...this.validate(input, true), workspaceId: input.workspaceId, ...(input.parentProjectId ? { parentProjectId: input.parentProjectId } : {}) } as CreateProjectInput, correlationId);
    if (!project) throw new NotFoundError("Workspace");
    return project;
  }

  async get(projectId: string, userId: string) {
    const project = await this.projects.findById(projectId, userId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  list(userId: string, query: ProjectListQuery) {
    if (!query.workspaceId) throw new ValidationError("workspaceId is required");
    if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 100) throw new ValidationError("limit must be between 1 and 100");
    if (query.status && query.status !== "all" && !PROJECT_STATUSES.includes(query.status)) throw new ValidationError("Invalid project status");
    if (query.discipline && !PROJECT_DISCIPLINES.includes(query.discipline)) throw new ValidationError("Invalid project discipline");
    if (query.type && !PROJECT_TYPES.includes(query.type)) throw new ValidationError("Invalid project type");
    if (!PROJECT_SORTS.includes(query.sort)) throw new ValidationError("Invalid project sort");
    if (!['asc','desc'].includes(query.direction)) throw new ValidationError("Invalid sort direction");
    if (query.search !== undefined) query.search = clean(query.search, "Search", 1, 120);
    return this.projects.list(userId, query);
  }

  async update(projectId: string, userId: string, input: UpdateProjectInput, correlationId: string) {
    const project = await this.projects.update(projectId, userId, this.validate(input, false), correlationId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  async archive(projectId: string, userId: string, correlationId: string) {
    const project = await this.projects.archive(projectId, userId, correlationId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  private validate(input: Partial<CreateProjectInput & UpdateProjectInput>, creating: boolean): UpdateProjectInput {
    const output: UpdateProjectInput = {};
    if (creating || input.name !== undefined) output.name = clean(input.name ?? "", "Project name", 2, 120);
    if (input.code !== undefined) {
      if (input.code === null || input.code.trim() === "") output.code = null;
      else { const code = input.code.normalize("NFKC").trim().toUpperCase(); if (!CODE.test(code)) throw new ValidationError("Invalid project code"); output.code = code; }
    }
    if (input.description !== undefined) output.description = input.description ? clean(input.description, "Project description", 0, 2000) : "";
    if (input.type !== undefined) { if (!PROJECT_TYPES.includes(input.type)) throw new ValidationError("Invalid project type"); output.type = input.type; }
    if (input.primaryDiscipline !== undefined) { if (!PROJECT_DISCIPLINES.includes(input.primaryDiscipline)) throw new ValidationError("Invalid primary discipline"); output.primaryDiscipline = input.primaryDiscipline; }
    if (input.relatedDisciplines !== undefined) {
      if (!Array.isArray(input.relatedDisciplines) || input.relatedDisciplines.length > 8 || input.relatedDisciplines.some((item) => !PROJECT_DISCIPLINES.includes(item as ProjectDiscipline))) throw new ValidationError("Invalid related disciplines");
      output.relatedDisciplines = [...new Set(input.relatedDisciplines)];
    }
    if (input.visibility !== undefined) { if (!PROJECT_VISIBILITIES.includes(input.visibility)) throw new ValidationError("Invalid project visibility"); output.visibility = input.visibility; }
    if (input.hierarchyType !== undefined) { if (!PROJECT_HIERARCHY_TYPES.includes(input.hierarchyType)) throw new ValidationError("Invalid hierarchy type"); output.hierarchyType = input.hierarchyType; }
    if (input.language !== undefined) { if (!LANGUAGE.test(input.language)) throw new ValidationError("Invalid language code"); output.language = input.language; }
    if (input.timezone !== undefined) { if (!validTimezone(input.timezone)) throw new ValidationError("Invalid IANA timezone"); output.timezone = input.timezone; }
    for (const key of ["startDate", "targetDate"] as const) {
      if (input[key] !== undefined) { if (input[key] !== null && !DATE.test(input[key]!)) throw new ValidationError(`Invalid ${key}`); output[key] = input[key]; }
    }
    if (output.startDate && output.targetDate && output.startDate > output.targetDate) throw new ValidationError("targetDate must be on or after startDate");
    if (input.responsibleUserId !== undefined) output.responsibleUserId = input.responsibleUserId;
    if (input.status !== undefined) { if (!PROJECT_STATUSES.includes(input.status as ProjectStatus)) throw new ValidationError("Invalid project status"); output.status = input.status; }
    if (input.settings !== undefined) { if (input.settings === null || typeof input.settings !== "object" || Array.isArray(input.settings)) throw new ValidationError("Invalid project settings"); output.settings = input.settings; }
    if (input.metadata !== undefined) {
      if (input.metadata === null || typeof input.metadata !== "object" || Array.isArray(input.metadata)) throw new ValidationError("Invalid project metadata");
      const entries = Object.entries(input.metadata);
      if (entries.length > 5 || entries.some(([key, value]) => !METADATA_KEYS.has(key) || typeof value !== "string" || value.length > 500)) throw new ValidationError("Invalid project metadata");
      output.metadata = Object.fromEntries(entries.map(([key, value]) => [key, value ? clean(value, `Metadata ${key}`, 0, 500) : ""]));
    }
    return output;
  }
}
