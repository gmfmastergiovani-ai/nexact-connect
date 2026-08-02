import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import { PROJECT_HIERARCHY_TYPES, PROJECT_VISIBILITIES, type CreateProjectInput } from "../domain/project";
import type { ProjectRepository } from "./ports";

export class ProjectService {
  constructor(private readonly projects: ProjectRepository) {}

  async create(userId: string, input: CreateProjectInput, correlationId: string) {
    this.validate(input, true);
    return this.projects.create(userId, input, correlationId);
  }

  async get(projectId: string, userId: string) {
    const project = await this.projects.findById(projectId, userId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  list(userId: string, limit: number, cursor?: string) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ValidationError("limit must be between 1 and 100");
    }
    return this.projects.listForUser(userId, limit, cursor);
  }

  async update(projectId: string, userId: string, input: Partial<CreateProjectInput>, correlationId: string) {
    this.validate(input, false);
    const project = await this.projects.update(projectId, userId, input, correlationId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  async archive(projectId: string, userId: string, correlationId: string) {
    const project = await this.projects.archive(projectId, userId, correlationId);
    if (!project) throw new NotFoundError("Project");
    return project;
  }

  private validate(input: Partial<CreateProjectInput>, creating: boolean): void {
    if (creating && !input.name?.trim()) throw new ValidationError("Project name is required");
    if (input.name !== undefined && (input.name.trim().length < 2 || input.name.length > 120)) {
      throw new ValidationError("Project name must have 2 to 120 characters");
    }
    if (input.description && input.description.length > 2000) {
      throw new ValidationError("Project description must have at most 2000 characters");
    }
    if (input.visibility && !PROJECT_VISIBILITIES.includes(input.visibility)) {
      throw new ValidationError("Invalid project visibility");
    }
    if (input.hierarchyType && !PROJECT_HIERARCHY_TYPES.includes(input.hierarchyType)) {
      throw new ValidationError("Invalid hierarchy type");
    }
  }
}

