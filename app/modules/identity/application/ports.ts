import type { NexactIdentity, SessionView } from "../domain/identity";

export interface IdentityProvider {
  authenticate(request: Request): Promise<NexactIdentity | null>;
  logoutUrl(returnTo: string): string;
}

export interface SessionRepository {
  establish(
    identity: NexactIdentity,
    device: DeviceInput,
    correlationId: string,
  ): Promise<{ session: SessionView; rawToken: string }>;
  findByToken(rawToken: string): Promise<SessionView | null>;
  revoke(rawToken: string, reason: string, correlationId: string): Promise<boolean>;
  revokeAllForUser(userId: string, reason: string, correlationId: string): Promise<number>;
}

export interface DeviceInput {
  fingerprint: string;
  platform: string;
  clientName: string;
  approximateLocation?: string;
}

