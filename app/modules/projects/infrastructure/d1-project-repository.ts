import { and, desc, eq, lt, or } from "drizzle-orm";
import type { ProjectRepository } from "../application/ports";
import type { CreateProjectInput, Project, ProjectHierarchyType, ProjectVisibility } from "../domain/project";
import { getDb } from "@/db";
import { auditEvents, projectFolders, projectMemberships, projectMetadata, projects, projectStatusHistory, workspaceContexts } from "@/db/schema";

const DEFAULT_FOLDERS = [
  ["Documentos", "documents"],
  ["Desenhos", "drawings"],
  ["Relatórios", "reports"],
  ["Fotos", "photos"],
  ["Anexos", "attachments"],
  ["Revisões", "revisions"],
  ["Compartilhamentos", "shares"],
] as const;

function toProject(row: typeof projects.$inferSelect): Project {
  return {
    ...row,
    hierarchyType: row.hierarchyType as ProjectHierarchyType,
    visibility: row.visibility as ProjectVisibility,
    settings: JSON.parse(row.settingsJson) as Record<string, unknown>,
  };
}

function encodeCursor(project: Project): string {
  return btoa(JSON.stringify([project.updatedAt, project.id]));
}

function decodeCursor(cursor: string): [string, string] | null {
  try {
    const parsed = JSON.parse(atob(cursor));
    return Array.isArray(parsed) && parsed.length === 2 && parsed.every((item) => typeof item === "string")
      ? [parsed[0], parsed[1]]
      : null;
  } catch {
    return null;
  }
}

export class D1ProjectRepository implements ProjectRepository {
  constructor(private readonly connection: D1Database) {}

  async create(ownerUserId: string, input: CreateProjectInput, correlationId: string): Promise<Project> {
    const db = getDb(this.connection);
    let workspace = await db.select().from(workspaceContexts).where(and(eq(workspaceContexts.ownerUserId, ownerUserId), eq(workspaceContexts.kind, "personal"))).get();
    if (!workspace) {
      workspace = { id: crypto.randomUUID(), ownerUserId, kind: "personal", name: "Meu workspace", createdAt: new Date().toISOString() };
      await db.insert(workspaceContexts).values(workspace);
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const row: typeof projects.$inferInsert = {
      id,
      workspaceId: workspace.id,
      parentProjectId: input.parentProjectId,
      hierarchyType: input.hierarchyType ?? "project",
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      ownerUserId,
      organizationId: input.organizationId,
      visibility: input.visibility ?? "private",
      language: input.language ?? "pt-BR",
      settingsJson: JSON.stringify(input.settings ?? {}),
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(projects).values(row);
    await db.insert(projectMemberships).values({ id: crypto.randomUUID(), projectId: id, userId: ownerUserId, role: "owner" });
    await db.insert(projectFolders).values(DEFAULT_FOLDERS.map(([name, kind], position) => ({ id: crypto.randomUUID(), projectId: id, name, kind, position })));
    if (input.metadata) {
      const entries = Object.entries(input.metadata).slice(0, 50);
      if (entries.length > 0) {
        await db.insert(projectMetadata).values(entries.map(([key, value]) => ({ id: crypto.randomUUID(), projectId: id, key, value })));
      }
    }
    await db.insert(projectStatusHistory).values({ id: crypto.randomUUID(), projectId: id, fromStatus: null, toStatus: "active", actorUserId: ownerUserId, reason: "created" });
    await this.audit(db, ownerUserId, "project.created", id, correlationId);
    return toProject((await db.select().from(projects).where(eq(projects.id, id)).get())!);
  }

  async findById(projectId: string, userId: string): Promise<Project | null> {
    const db = getDb(this.connection);
    const row = await db.select().from(projects).where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId))).get();
    return row ? toProject(row) : null;
  }

  async listForUser(userId: string, limit: number, cursor?: string) {
    const db = getDb(this.connection);
    const decoded = cursor ? decodeCursor(cursor) : null;
    const conditions = [eq(projects.ownerUserId, userId)];
    if (decoded) {
      conditions.push(or(lt(projects.updatedAt, decoded[0]), and(eq(projects.updatedAt, decoded[0]), lt(projects.id, decoded[1])))!);
    }
    const rows = await db.select().from(projects).where(and(...conditions)).orderBy(desc(projects.updatedAt), desc(projects.id)).limit(limit + 1);
    const items = rows.slice(0, limit).map(toProject);
    return { items, nextCursor: rows.length > limit && items.length ? encodeCursor(items[items.length - 1]) : null };
  }

  async update(projectId: string, userId: string, patch: Partial<CreateProjectInput>, correlationId: string): Promise<Project | null> {
    const db = getDb(this.connection);
    const current = await this.findById(projectId, userId);
    if (!current || current.status === "archived") return null;
    const update: Partial<typeof projects.$inferInsert> = { updatedAt: new Date().toISOString(), version: current.version + 1 };
    if (patch.name !== undefined) update.name = patch.name.trim();
    if (patch.description !== undefined) update.description = patch.description.trim();
    if (patch.visibility !== undefined) update.visibility = patch.visibility;
    if (patch.language !== undefined) update.language = patch.language;
    if (patch.organizationId !== undefined) update.organizationId = patch.organizationId;
    if (patch.settings !== undefined) update.settingsJson = JSON.stringify(patch.settings);
    await db.update(projects).set(update).where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));
    await this.audit(db, userId, "project.updated", projectId, correlationId);
    return this.findById(projectId, userId);
  }

  async archive(projectId: string, userId: string, correlationId: string): Promise<Project | null> {
    const db = getDb(this.connection);
    const current = await this.findById(projectId, userId);
    if (!current) return null;
    const now = new Date().toISOString();
    await db.update(projects).set({ status: "archived", archivedAt: now, updatedAt: now, version: current.version + 1 }).where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));
    await db.insert(projectStatusHistory).values({ id: crypto.randomUUID(), projectId, fromStatus: current.status, toStatus: "archived", actorUserId: userId, reason: "user_archive" });
    await this.audit(db, userId, "project.archived", projectId, correlationId);
    return this.findById(projectId, userId);
  }

  private async audit(db: ReturnType<typeof getDb>, actorId: string, action: string, resourceId: string, correlationId: string) {
    await db.insert(auditEvents).values({ id: crypto.randomUUID(), actorId, action, resourceType: "project", resourceId, outcome: "success", correlationId, origin: "connect-api" });
  }
}

