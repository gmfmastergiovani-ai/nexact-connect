import type { Community, CreateCommunityInput, UpdateCommunityInput } from "../domain/community";

export interface CommunityRepository {
  create(ownerUserId: string, input: CreateCommunityInput, correlationId: string): Promise<Community>;
  findByIdAuthorized(communityId: string, userId: string): Promise<Community | null>;
  findBySlugAuthorized(slug: string, userId: string): Promise<Community | null>;
  listAccessible(userId: string, scope: "mine" | "accessible", limit: number, cursor?: string): Promise<{ items: Community[]; nextCursor: string | null }>;
  update(communityId: string, userId: string, patch: UpdateCommunityInput, correlationId: string): Promise<Community | null>;
  archive(communityId: string, userId: string, correlationId: string): Promise<Community | null>;
  countOwnedActive(userId: string): Promise<number>;
  isCategoryActive(categoryId: string): Promise<boolean>;
  areTagsActive(tags: string[]): Promise<boolean>;
  recordDenied(userId: string, action: string, reason: string, correlationId: string): Promise<void>;
}
