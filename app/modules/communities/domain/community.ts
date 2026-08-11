export const COMMUNITY_VISIBILITIES = ["private", "restricted", "public"] as const;
export const COMMUNITY_LIFECYCLE_STATUSES = ["active", "archived", "suspended", "deleted"] as const;
export const COMMUNITY_TRUST_STATUSES = ["normal", "verified", "official"] as const;
export const COMMUNITY_CATEGORIES = ["general", "engineering", "architecture", "cad-bim", "topography"] as const;

export type CommunityVisibility = (typeof COMMUNITY_VISIBILITIES)[number];
export type CommunityLifecycleStatus = (typeof COMMUNITY_LIFECYCLE_STATUSES)[number];
export type CommunityTrustStatus = (typeof COMMUNITY_TRUST_STATUSES)[number];
export type CommunityCategory = string;

export interface Community {
  id: string;
  ownerUserId: string;
  contextType: "user" | "organization" | "platform";
  contextId: string;
  tenantId: string | null;
  name: string;
  slug: string;
  description: string;
  categoryId: CommunityCategory;
  language: string;
  visibility: CommunityVisibility;
  lifecycleStatus: CommunityLifecycleStatus;
  trustStatus: CommunityTrustStatus;
  isFeatured: boolean;
  featuredAt: string | null;
  avatarFileId: string | null;
  bannerFileId: string | null;
  rulesSummary: string;
  metadata: Readonly<Record<string, unknown>>;
  platformManaged: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface CreateCommunityInput {
  name: string;
  description?: string;
  categoryId?: CommunityCategory;
  language?: string;
  visibility?: CommunityVisibility;
  rulesSummary?: string;
  tags?: string[];
}

export type UpdateCommunityInput = Partial<CreateCommunityInput>;

const RESERVED_IDENTITIES = [
  "nexact",
  "nexactoficial",
  "nexactcad",
  "nexactcadoficial",
  "cadconnect",
  "suportenexact",
  "administracaonexact",
  "adminnexact",
];

const RESERVED_SLUGS = new Set(["new", "create", "settings", "admin", "api", "official", "support", "cad-connect", "nexact", "nexactcad", "suporte-nexact"]);

export function normalizeIdentityName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[0134@]/g, (character) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "@": "a" })[character] ?? character)
    .replace(/[^a-z0-9]/g, "");
}

export function isReservedCommunityName(value: string): boolean {
  const normalized = normalizeIdentityName(value);
  return RESERVED_IDENTITIES.some((reserved) => normalized === reserved || normalized.startsWith(reserved));
}

export function createCommunitySlug(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  if (slug.length < 2 || RESERVED_SLUGS.has(slug)) return `community-${slug || "space"}`;
  return slug;
}

export function isSafeCommunitySlug(value: string): boolean {
  return value.length >= 2 && value.length <= 87 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && !value.includes("..") && !value.includes("/");
}

export function canViewCommunity(community: Community, userId: string): boolean {
  if (community.ownerUserId === userId) return community.lifecycleStatus !== "deleted";
  return community.lifecycleStatus === "active" && community.visibility !== "private";
}

export function canDiscoverCommunity(community: Community, userId: string): boolean {
  return canViewCommunity(community, userId) && (community.ownerUserId === userId || community.visibility !== "private");
}

export function canEditCommunity(community: Community, userId: string): boolean {
  return community.ownerUserId === userId && community.lifecycleStatus === "active";
}

export function canArchiveCommunity(community: Community, userId: string): boolean {
  return canEditCommunity(community, userId);
}
