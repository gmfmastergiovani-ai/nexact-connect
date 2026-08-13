import type { CreateWorkspaceInput, UpdateWorkspaceInput, Workspace } from "../domain/workspace";

export interface WorkspaceRepository {
  ensurePersonal(userId: string, correlationId: string): Promise<Workspace>;
  create(userId: string, input: CreateWorkspaceInput, correlationId: string): Promise<Workspace>;
  findAuthorized(workspaceId: string, userId: string): Promise<Workspace | null>;
  listAccessible(userId: string, limit: number, cursor?: string): Promise<{ items: Workspace[]; nextCursor: string | null; activeWorkspaceId: string }>;
  update(workspaceId: string, userId: string, patch: UpdateWorkspaceInput, correlationId: string): Promise<Workspace | null>;
  archive(workspaceId: string, userId: string, correlationId: string): Promise<Workspace | null>;
  select(workspaceId: string, userId: string, correlationId: string): Promise<Workspace | null>;
  countOwnedActive(userId: string): Promise<number>;
  recordDenied(userId: string, action: string, resourceId: string | null, reason: string, correlationId: string): Promise<void>;
}

