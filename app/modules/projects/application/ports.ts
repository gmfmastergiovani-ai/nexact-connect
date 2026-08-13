import type { CreateProjectInput, Project, ProjectListQuery, UpdateProjectInput } from "../domain/project";

export interface ProjectRepository {
  create(actorUserId: string, input: CreateProjectInput, correlationId: string): Promise<Project | null>;
  findById(projectId: string, userId: string): Promise<Project | null>;
  list(userId: string, query: ProjectListQuery): Promise<{ items: Project[]; nextCursor: string | null }>;
  update(projectId: string, userId: string, patch: UpdateProjectInput, correlationId: string): Promise<Project | null>;
  archive(projectId: string, userId: string, correlationId: string): Promise<Project | null>;
}
