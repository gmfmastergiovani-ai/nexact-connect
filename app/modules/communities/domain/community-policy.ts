import { canArchiveCommunity, canDiscoverCommunity, canEditCommunity, canViewCommunity, type Community } from "./community";

export const CommunityPolicy = Object.freeze({
  canView(community: Community, userId: string): boolean {
    return canViewCommunity(community, userId);
  },
  canDiscover(community: Community, userId: string): boolean {
    return canDiscoverCommunity(community, userId);
  },
  canEdit(community: Community, userId: string): boolean {
    return canEditCommunity(community, userId);
  },
  canArchive(community: Community, userId: string): boolean {
    return canArchiveCommunity(community, userId);
  },
  canManage(community: Community, userId: string): boolean {
    return community.ownerUserId === userId && community.lifecycleStatus !== "deleted";
  },
});
