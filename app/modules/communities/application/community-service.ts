import { getConfig } from "@/app/core/config";
import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import {
  COMMUNITY_VISIBILITIES,
  createCommunitySlug,
  isReservedCommunityName,
  isSafeCommunitySlug,
  type CreateCommunityInput,
  type UpdateCommunityInput,
} from "../domain/community";
import type { CommunityRepository } from "./ports";

const LANGUAGE_PATTERN = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const ACTIVE_CONTENT_PATTERN = /<\/?(?:script|iframe|object|embed|svg|math)|javascript:|data:text\/html/i;

export class CommunityService {
  constructor(private readonly communities: CommunityRepository) {}

  async create(userId: string, raw: CreateCommunityInput, correlationId: string) {
    const input = await this.validateAndNormalize(userId, raw, correlationId, true) as CreateCommunityInput;
    const config = getConfig().communities;
    if (!config.creationEnabled) throw new ValidationError("Community creation is temporarily unavailable");
    if (await this.communities.countOwnedActive(userId) >= config.maxOwnedPerUser) {
      await this.communities.recordDenied(userId, "community.create", "quota_exceeded", correlationId);
      throw new ValidationError("Community creation quota reached");
    }
    return this.communities.create(userId, input, correlationId);
  }

  async getById(communityId: string, userId: string) {
    if (!/^[0-9a-f-]{36}$/i.test(communityId)) throw new NotFoundError("Community");
    const community = await this.communities.findByIdAuthorized(communityId, userId);
    if (!community) throw new NotFoundError("Community");
    return community;
  }

  async getBySlug(slug: string, userId: string) {
    if (!isSafeCommunitySlug(slug)) throw new NotFoundError("Community");
    const community = await this.communities.findBySlugAuthorized(slug, userId);
    if (!community) throw new NotFoundError("Community");
    return community;
  }

  list(userId: string, scope: "mine" | "accessible", limit: number, cursor?: string) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ValidationError("limit must be between 1 and 50");
    if (scope !== "mine" && scope !== "accessible") throw new ValidationError("Invalid community scope");
    return this.communities.listAccessible(userId, scope, limit, cursor);
  }

  async update(communityId: string, userId: string, raw: UpdateCommunityInput, correlationId: string) {
    const patch = await this.validateAndNormalize(userId, raw, correlationId, false);
    const community = await this.communities.update(communityId, userId, patch, correlationId);
    if (!community) throw new NotFoundError("Community");
    return community;
  }

  async archive(communityId: string, userId: string, correlationId: string) {
    const community = await this.communities.archive(communityId, userId, correlationId);
    if (!community) throw new NotFoundError("Community");
    return community;
  }

  private async validateAndNormalize(userId: string, input: UpdateCommunityInput, correlationId: string, creating: boolean): Promise<UpdateCommunityInput & { name?: string }> {
    if (creating && typeof input.name !== "string") throw new ValidationError("Community name is required");
    const normalized: UpdateCommunityInput = {};
    if (input.name !== undefined) {
      const name = input.name.normalize("NFKC").replace(/\s+/g, " ").trim();
      if (name.length < 3 || name.length > 100) throw new ValidationError("Community name must have 3 to 100 characters");
      if (ACTIVE_CONTENT_PATTERN.test(name)) throw new ValidationError("Community name contains unsafe content");
      if (isReservedCommunityName(name)) {
        await this.communities.recordDenied(userId, "community.create", "reserved_identity", correlationId);
        throw new ValidationError("This community name is reserved by NEXACT governance");
      }
      if (!isSafeCommunitySlug(createCommunitySlug(name))) throw new ValidationError("Community name cannot produce a safe URL");
      normalized.name = name;
    }
    if (input.description !== undefined) {
      const description = input.description.normalize("NFKC").trim();
      if (description.length > 2_000 || ACTIVE_CONTENT_PATTERN.test(description)) throw new ValidationError("Community description is invalid or unsafe");
      normalized.description = description;
    }
    if (input.rulesSummary !== undefined) {
      const rules = input.rulesSummary.normalize("NFKC").trim();
      if (rules.length > 2_000 || ACTIVE_CONTENT_PATTERN.test(rules)) throw new ValidationError("Community rules are invalid or unsafe");
      normalized.rulesSummary = rules;
    }
    if (input.categoryId !== undefined) {
      if (!/^[a-z0-9-]{2,80}$|^[0-9a-f-]{36}$/i.test(input.categoryId) || !await this.communities.isCategoryActive(input.categoryId)) throw new ValidationError("Invalid community category");
      normalized.categoryId = input.categoryId;
    }
    if (input.language !== undefined) {
      if (!LANGUAGE_PATTERN.test(input.language)) throw new ValidationError("Invalid community language");
      normalized.language = input.language;
    }
    if (input.visibility !== undefined) {
      if (!COMMUNITY_VISIBILITIES.includes(input.visibility)) throw new ValidationError("Invalid community visibility");
      normalized.visibility = input.visibility;
    }
    if (input.tags !== undefined) {
      if (!Array.isArray(input.tags) || input.tags.length > 8 || input.tags.some(tag => typeof tag !== "string" || !/^[a-z0-9-]{2,80}$|^[0-9a-f-]{36}$/i.test(tag))) throw new ValidationError("Invalid community tags");
      const tags = [...new Set(input.tags)];
      if (!await this.communities.areTagsActive(tags)) throw new ValidationError("Invalid community tags");
      normalized.tags = tags;
    }
    return normalized;
  }
}
