export interface NexactIdentity {
  subjectId: string;
  issuer: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  locale: string;
  roles: readonly string[];
}

export interface SessionView {
  id: string;
  userId: string;
  deviceId: string | null;
  expiresAt: string;
  lastActivityAt: string;
}

