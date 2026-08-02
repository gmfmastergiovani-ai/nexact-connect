import type { CreateProjectInput, Project } from "../domain/project";

export interface ProjectRepository {
  create(ownerUserId: string, input: CreateProjectInput, correlationId: string): Promise<Project>;
  findById(projectId: string, userId: string): Promise<Project | null>;
  listForUser(userId: string, limit: number, cursor?: string): Promise<{ items: Project[]; nextCursor: string | null }>;
  update(projectId: string, userId: string, patch: Partial<CreateProjectInput>, correlationId: string): Promise<Project | null>;
  archive(projectId: string, userId: string, correlationId: string): Promise<Project | null>;
}

