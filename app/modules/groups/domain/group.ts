export type GroupRole = "owner" | "administrator" | "moderator" | "member" | "guest";
export type GroupPrivacy = "private" | "restricted";

export interface CreateGroupInput {
  name: string;
  description?: string;
  imageUrl?: string | null;
  category?: string;
  privacy?: GroupPrivacy;
  settings?: Readonly<Record<string, unknown>>;
}

export interface GroupSummary {
  id: string;
  conversationId: string;
  name: string;
  description: string;
  imageUrl: string | null;
  category: string;
  privacy: GroupPrivacy;
  role: GroupRole;
  memberCount: number;
  lastMessageAt: string | null;
  createdAt: string;
}

export interface GroupMemberView {
  userId: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  role: GroupRole;
  joinedAt: string;
}
