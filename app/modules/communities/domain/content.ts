export const CHANNEL_TYPES = ["text", "announcement"] as const;
export const CHANNEL_VISIBILITIES = ["community", "restricted"] as const;
export const DISCUSSION_STATUSES = ["open", "locked", "archived", "removed"] as const;
export const COMMUNITY_REACTIONS = ["👍", "❤️", "👏", "💡"] as const;
export type CommunityContentTarget = "message" | "discussion" | "reply";

export interface CommunityChannelView { id:string; communityId:string; conversationId:string; name:string; slug:string; description:string; type:"text"|"announcement"; visibility:"community"|"restricted"; position:number; status:string; createdAt:string; updatedAt:string; }
export interface CommunityMessageView { id:string; channelId:string; authorId:string; authorName:string; body:string; replyToMessageId:string|null; editedAt:string|null; deletedAt:string|null; createdAt:string; reactions:Array<{emoji:string;count:number;mine:boolean}>; attachments:Array<{id:string;displayName:string;sizeBytes:number}>; }
export interface CommunityDiscussionView { id:string; communityId:string; channelId:string|null; authorId:string; authorName:string; title:string; body:string; tags:string[]; status:"open"|"locked"|"archived"|"removed"; editedAt:string|null; lockedAt:string|null; pinnedAt:string|null; deletedAt:string|null; createdAt:string; updatedAt:string; replyCount:number; reactions:Array<{emoji:string;count:number;mine:boolean}>; attachments:Array<{id:string;displayName:string;sizeBytes:number}>; }
export interface CommunityReplyView { id:string; discussionId:string; authorId:string; authorName:string; body:string; editedAt:string|null; deletedAt:string|null; createdAt:string; reactions:Array<{emoji:string;count:number;mine:boolean}>; attachments:Array<{id:string;displayName:string;sizeBytes:number}>; }
