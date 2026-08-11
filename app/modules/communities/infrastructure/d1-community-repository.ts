import { and, desc, eq, lt, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { auditEvents, communities, domainEvents } from "@/db/schema";
import type { CommunityRepository } from "../application/ports";
import {
  createCommunitySlug,
  normalizeIdentityName,
  type Community,
  type CommunityCategory,
  type CommunityLifecycleStatus,
  type CommunityTrustStatus,
  type CommunityVisibility,
  type CreateCommunityInput,
  type UpdateCommunityInput,
} from "../domain/community";

function toCommunity(row: typeof communities.$inferSelect): Community {
  return {
    ...row,
    contextType: row.contextType as Community["contextType"],
    categoryId: row.categoryId as CommunityCategory,
    visibility: row.visibility as CommunityVisibility,
    lifecycleStatus: row.lifecycleStatus as CommunityLifecycleStatus,
    trustStatus: row.trustStatus as CommunityTrustStatus,
    metadata: JSON.parse(row.metadataJson) as Record<string, unknown>,
  };
}

function encodeCursor(community: Community): string {
  return btoa(JSON.stringify([community.updatedAt, community.id]));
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

export class D1CommunityRepository implements CommunityRepository {
  constructor(private readonly connection: D1Database) {}

  async create(ownerUserId: string, input: CreateCommunityInput, correlationId: string): Promise<Community> {
    const db = getDb(this.connection);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const baseSlug = createCommunitySlug(input.name);
    const requestedCategory=input.categoryId??"general";
    const category = await this.connection.prepare("SELECT id,slug FROM community_categories WHERE status='active' AND (id=? OR slug=? OR slug=CASE ? WHEN 'engineering' THEN 'engenharia-civil' WHEN 'cad-bim' THEN 'bim' WHEN 'topography' THEN 'topografia' ELSE ? END) LIMIT 1").bind(requestedCategory,requestedCategory,requestedCategory,requestedCategory).first<{id:string;slug:string}>();
    const collision = await db.select({ id: communities.id }).from(communities).where(eq(communities.slug, baseSlug)).get();
    const slug = collision ? `${baseSlug.slice(0, 80)}-${id.slice(0, 6)}` : baseSlug;
    const row: typeof communities.$inferInsert = {
      id,
      ownerUserId,
      contextType: "user",
      contextId: ownerUserId,
      tenantId: null,
      name: input.name,
      normalizedName: normalizeIdentityName(input.name),
      slug,
      description: input.description ?? "",
      categoryId: category?.slug ?? "general",
      language: input.language ?? "pt-BR",
      visibility: input.visibility ?? "private",
      lifecycleStatus: "active",
      trustStatus: "normal",
      rulesSummary: input.rulesSummary ?? "",
      metadataJson: "{}",
      platformManaged: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(communities).values(row);
    if (category) await this.connection.prepare("INSERT INTO community_category_assignments (community_id,category_id,is_primary,created_at) VALUES (?,?,1,?) ON CONFLICT(community_id,category_id) DO UPDATE SET is_primary=1").bind(id, category.id, now).run();
    if (input.tags?.length) {
      const selectedTags=await this.connection.prepare(`SELECT id FROM community_tags WHERE status='active' AND (id IN (${input.tags.map(()=>"?").join(",")}) OR slug IN (${input.tags.map(()=>"?").join(",")}))`).bind(...input.tags,...input.tags).all<{id:string}>();
      if(selectedTags.results.length) await this.connection.batch(selectedTags.results.map(tag=>this.connection.prepare("INSERT INTO community_tag_assignments (community_id,tag_id,created_at) VALUES (?,?,?) ON CONFLICT(community_id,tag_id) DO NOTHING").bind(id,tag.id,now)));
    }
    await this.connection.prepare("INSERT INTO community_directory_stats (community_id,member_count,message_count,discussion_count,activity_score,last_activity_at,updated_at) VALUES (?,1,0,0,0,?,?) ON CONFLICT(community_id) DO NOTHING").bind(id, now, now).run();
    await this.connection.prepare(`INSERT INTO community_memberships (id,community_id,user_id,status,role,joined_at,approved_at,approved_by,metadata_json,version,created_at,updated_at)
      VALUES (?,?,?,'active','owner',?,?,?,'{}',1,?,?) ON CONFLICT(community_id,user_id) DO NOTHING`).bind(crypto.randomUUID(), id, ownerUserId, now, now, ownerUserId, now, now).run();
    const conversationId = crypto.randomUUID();
    await this.connection.batch([
      this.connection.prepare("INSERT INTO conversations (id,kind,direct_key,created_by,status,created_at,updated_at) VALUES (?,'community_channel',?,?,'active',?,?)").bind(conversationId, `community:${id}:geral`, ownerUserId, now, now),
      this.connection.prepare("INSERT INTO community_channels (id,community_id,conversation_id,name,slug,description,type,visibility,position,status,created_by,created_at,updated_at) VALUES (?,?,?,?,?,'Canal principal da comunidade','text','community',0,'active',?,?,?)").bind(crypto.randomUUID(), id, conversationId, "geral", "geral", ownerUserId, now, now),
    ]);
    await this.record(db, ownerUserId, "CommunityCreated", "community.created", id, correlationId, { visibility: row.visibility });
    return toCommunity((await db.select().from(communities).where(eq(communities.id, id)).get())!);
  }

  async findByIdAuthorized(communityId: string, userId: string): Promise<Community | null> {
    return this.findAuthorized(eq(communities.id, communityId), userId);
  }

  async findBySlugAuthorized(slug: string, userId: string): Promise<Community | null> {
    return this.findAuthorized(eq(communities.slug, slug), userId);
  }

  async listAccessible(userId: string, scope: "mine" | "accessible", limit: number, cursor?: string) {
    const db = getDb(this.connection);
    const decoded = cursor ? decodeCursor(cursor) : null;
    const audience = scope === "mine"
      ? or(eq(communities.ownerUserId, userId), and(eq(communities.lifecycleStatus, "active"), sql`EXISTS (SELECT 1 FROM community_memberships cm WHERE cm.community_id=${communities.id} AND cm.user_id=${userId} AND cm.status='active')`))!
      : or(
          eq(communities.ownerUserId, userId),
          and(eq(communities.lifecycleStatus, "active"), sql`EXISTS (SELECT 1 FROM community_memberships cm WHERE cm.community_id=${communities.id} AND cm.user_id=${userId} AND cm.status='active')`),
          and(ne(communities.visibility, "private"), eq(communities.lifecycleStatus, "active"), sql`NOT EXISTS (SELECT 1 FROM community_memberships cb WHERE cb.community_id=${communities.id} AND cb.user_id=${userId} AND cb.status='banned')`),
        )!;
    const conditions = [audience];
    if (decoded) conditions.push(or(lt(communities.updatedAt, decoded[0]), and(eq(communities.updatedAt, decoded[0]), lt(communities.id, decoded[1])))!);
    const rows = await db.select().from(communities).where(and(...conditions)).orderBy(desc(communities.updatedAt), desc(communities.id)).limit(limit + 1);
    const items = rows.slice(0, limit).map(toCommunity);
    return { items, nextCursor: rows.length > limit && items.length ? encodeCursor(items[items.length - 1]) : null };
  }

  async update(communityId: string, userId: string, patch: UpdateCommunityInput, correlationId: string): Promise<Community | null> {
    const db = getDb(this.connection);
    const currentRow = await db.select().from(communities).where(and(eq(communities.id, communityId), eq(communities.ownerUserId, userId), eq(communities.lifecycleStatus, "active"))).get();
    if (!currentRow) return null;
    const current = toCommunity(currentRow);
    const update: Partial<typeof communities.$inferInsert> = { updatedAt: new Date().toISOString(), version: current.version + 1 };
    if (patch.name !== undefined) {
      update.name = patch.name;
      update.normalizedName = normalizeIdentityName(patch.name);
    }
    if (patch.description !== undefined) update.description = patch.description;
    const selectedCategory = patch.categoryId === undefined ? null : await this.connection.prepare("SELECT id,slug FROM community_categories WHERE status='active' AND (id=? OR slug=? OR slug=CASE ? WHEN 'engineering' THEN 'engenharia-civil' WHEN 'cad-bim' THEN 'bim' WHEN 'topography' THEN 'topografia' ELSE ? END) LIMIT 1").bind(patch.categoryId,patch.categoryId,patch.categoryId,patch.categoryId).first<{id:string;slug:string}>();
    if (selectedCategory) update.categoryId = selectedCategory.slug;
    if (patch.language !== undefined) update.language = patch.language;
    if (patch.visibility !== undefined) update.visibility = patch.visibility;
    if (patch.rulesSummary !== undefined) update.rulesSummary = patch.rulesSummary;
    await db.update(communities).set(update).where(and(eq(communities.id, communityId), eq(communities.ownerUserId, userId), eq(communities.lifecycleStatus, "active")));
    if (selectedCategory) await this.connection.batch([
      this.connection.prepare("UPDATE community_category_assignments SET is_primary=0 WHERE community_id=?").bind(communityId),
      this.connection.prepare("INSERT INTO community_category_assignments (community_id,category_id,is_primary,created_at) VALUES (?,?,1,?) ON CONFLICT(community_id,category_id) DO UPDATE SET is_primary=1").bind(communityId, selectedCategory.id, new Date().toISOString()),
    ]);
    if (patch.tags !== undefined) {
      const selectedTags=patch.tags.length?await this.connection.prepare(`SELECT id FROM community_tags WHERE status='active' AND (id IN (${patch.tags.map(()=>"?").join(",")}) OR slug IN (${patch.tags.map(()=>"?").join(",")}))`).bind(...patch.tags,...patch.tags).all<{id:string}>():{results:[] as {id:string}[]};
      await this.connection.prepare("DELETE FROM community_tag_assignments WHERE community_id=?").bind(communityId).run();
      if(selectedTags.results.length)await this.connection.batch(selectedTags.results.map(tag=>this.connection.prepare("INSERT INTO community_tag_assignments (community_id,tag_id,created_at) VALUES (?,?,?)").bind(communityId,tag.id,new Date().toISOString())));
    }
    const visibilityChanged = patch.visibility !== undefined && patch.visibility !== current.visibility;
    await this.record(db, userId, visibilityChanged ? "CommunityVisibilityChanged" : "CommunityUpdated", visibilityChanged ? "community.visibility_changed" : "community.updated", communityId, correlationId, visibilityChanged ? { from: current.visibility, to: patch.visibility } : {});
    return this.findByIdAuthorized(communityId, userId);
  }

  async archive(communityId: string, userId: string, correlationId: string): Promise<Community | null> {
    const db = getDb(this.connection);
    const current = await db.select().from(communities).where(and(eq(communities.id, communityId), eq(communities.ownerUserId, userId), eq(communities.lifecycleStatus, "active"))).get();
    if (!current) return null;
    const now = new Date().toISOString();
    await db.update(communities).set({ lifecycleStatus: "archived", archivedAt: now, updatedAt: now, version: current.version + 1 }).where(and(eq(communities.id, communityId), eq(communities.ownerUserId, userId), eq(communities.lifecycleStatus, "active")));
    await this.record(db, userId, "CommunityArchived", "community.archived", communityId, correlationId, {});
    return this.findByIdAuthorized(communityId, userId);
  }

  async countOwnedActive(userId: string): Promise<number> {
    const db = getDb(this.connection);
    const row = await db.select({ count: sql<number>`count(*)` }).from(communities).where(and(eq(communities.ownerUserId, userId), eq(communities.lifecycleStatus, "active"))).get();
    return Number(row?.count ?? 0);
  }

  async isCategoryActive(categoryId: string): Promise<boolean> {
    return Boolean(await this.connection.prepare("SELECT 1 ok FROM community_categories WHERE status='active' AND (id=? OR slug=? OR slug=CASE ? WHEN 'engineering' THEN 'engenharia-civil' WHEN 'cad-bim' THEN 'bim' WHEN 'topography' THEN 'topografia' ELSE ? END) LIMIT 1").bind(categoryId,categoryId,categoryId,categoryId).first());
  }

  async areTagsActive(tags:string[]):Promise<boolean>{
    if(!tags.length)return true;const placeholders=tags.map(()=>"?").join(",");const row=await this.connection.prepare(`SELECT COUNT(DISTINCT id) count FROM community_tags WHERE status='active' AND (id IN (${placeholders}) OR slug IN (${placeholders}))`).bind(...tags,...tags).first<{count:number}>();return Number(row?.count??0)===tags.length;
  }

  async recordDenied(userId: string, action: string, reason: string, correlationId: string): Promise<void> {
    const db = getDb(this.connection);
    await db.insert(auditEvents).values({ id: crypto.randomUUID(), actorId: userId, action, resourceType: "community", resourceId: null, outcome: "denied", correlationId, origin: "connect-api", contextJson: JSON.stringify({ reason }) });
  }

  private async findAuthorized(predicate: ReturnType<typeof eq>, userId: string): Promise<Community | null> {
    const db = getDb(this.connection);
    const audience = or(
      eq(communities.ownerUserId, userId),
      and(eq(communities.lifecycleStatus, "active"), sql`EXISTS (SELECT 1 FROM community_memberships cm WHERE cm.community_id=${communities.id} AND cm.user_id=${userId} AND cm.status='active')`),
      and(ne(communities.visibility, "private"), eq(communities.lifecycleStatus, "active"), sql`NOT EXISTS (SELECT 1 FROM community_memberships cb WHERE cb.community_id=${communities.id} AND cb.user_id=${userId} AND cb.status='banned')`),
    )!;
    const row = await db.select().from(communities).where(and(predicate, audience, ne(communities.lifecycleStatus, "deleted"))).get();
    return row ? toCommunity(row) : null;
  }

  private async record(
    db: ReturnType<typeof getDb>,
    actorId: string,
    eventType: string,
    action: string,
    resourceId: string,
    correlationId: string,
    payload: Readonly<Record<string, unknown>>,
  ): Promise<void> {
    const now = new Date().toISOString();
    await db.insert(auditEvents).values({ id: crypto.randomUUID(), actorId, action, resourceType: "community", resourceId, outcome: "success", correlationId, origin: "connect-api", contextJson: JSON.stringify(payload) });
    await db.insert(domainEvents).values({ id: crypto.randomUUID(), eventType, aggregateId: resourceId, actorUserId: actorId, contextType: "community", contextId: resourceId, payloadJson: JSON.stringify(payload), correlationId, status: "pending", occurredAt: now });
  }
}
