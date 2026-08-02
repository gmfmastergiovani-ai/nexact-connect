import { and, eq, gt } from "drizzle-orm";
import type { DeviceInput, SessionRepository } from "../application/ports";
import type { NexactIdentity, SessionView } from "../domain/identity";
import { auditEvents, authSessions, userDevices, userProfiles } from "@/db/schema";
import { getDb } from "@/db";

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class D1SessionRepository implements SessionRepository {
  constructor(private readonly connection: D1Database) {}

  async establish(
    identity: NexactIdentity,
    device: DeviceInput,
    correlationId: string,
  ): Promise<{ session: SessionView; rawToken: string }> {
    const db = getDb(this.connection);
    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    const existing = await db.query.userProfiles.findFirst({
      where: and(
        eq(userProfiles.issuer, identity.issuer),
        eq(userProfiles.nexactSubjectId, identity.subjectId),
      ),
    });
    const effectiveUserId = existing?.id ?? userId;

    if (existing) {
      await db
        .update(userProfiles)
        .set({
          displayName: identity.displayName,
          email: identity.email,
          avatarUrl: identity.avatarUrl,
          locale: identity.locale,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(userProfiles.id, existing.id));
    } else {
      await db.insert(userProfiles).values({
        id: userId,
        nexactSubjectId: identity.subjectId,
        issuer: identity.issuer,
        displayName: identity.displayName,
        email: identity.email,
        avatarUrl: identity.avatarUrl,
        locale: identity.locale,
        lastSyncedAt: now,
      });
    }

    const fingerprintHash = await sha256(device.fingerprint);
    const existingDevice = await db.query.userDevices.findFirst({
      where: and(
        eq(userDevices.userId, effectiveUserId),
        eq(userDevices.fingerprintHash, fingerprintHash),
      ),
    });
    const deviceId = existingDevice?.id ?? crypto.randomUUID();
    if (existingDevice) {
      await db
        .update(userDevices)
        .set({ lastSeenAt: now, platform: device.platform, clientName: device.clientName })
        .where(eq(userDevices.id, deviceId));
    } else {
      await db.insert(userDevices).values({
        id: deviceId,
        userId: effectiveUserId,
        fingerprintHash,
        platform: device.platform,
        clientName: device.clientName,
        approximateLocation: device.approximateLocation,
        lastSeenAt: now,
      });
    }

    const rawToken = `${crypto.randomUUID()}${crypto.randomUUID()}`;
    const session: SessionView = {
      id: crypto.randomUUID(),
      userId: effectiveUserId,
      deviceId,
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
      lastActivityAt: now,
    };
    await db.insert(authSessions).values({
      ...session,
      sessionTokenHash: await sha256(rawToken),
    });
    await this.audit(db, effectiveUserId, "auth.session.started", session.id, correlationId);
    return { session, rawToken };
  }

  async findByToken(rawToken: string): Promise<SessionView | null> {
    const db = getDb(this.connection);
    const row = await db.query.authSessions.findFirst({
      where: and(
        eq(authSessions.sessionTokenHash, await sha256(rawToken)),
        eq(authSessions.status, "active"),
        gt(authSessions.expiresAt, new Date().toISOString()),
      ),
    });
    if (!row) return null;
    const now = new Date().toISOString();
    await db.update(authSessions).set({ lastActivityAt: now }).where(eq(authSessions.id, row.id));
    return { id: row.id, userId: row.userId, deviceId: row.deviceId, expiresAt: row.expiresAt, lastActivityAt: now };
  }

  async revoke(rawToken: string, reason: string, correlationId: string): Promise<boolean> {
    const db = getDb(this.connection);
    const hash = await sha256(rawToken);
    const row = await db.query.authSessions.findFirst({
      where: eq(authSessions.sessionTokenHash, hash),
    });
    if (!row || row.status !== "active") return false;
    const now = new Date().toISOString();
    await db.update(authSessions).set({ status: "revoked", revokedAt: now, revocationReason: reason }).where(eq(authSessions.id, row.id));
    await this.audit(db, row.userId, "auth.session.revoked", row.id, correlationId);
    return true;
  }

  async revokeAllForUser(userId: string, reason: string, correlationId: string): Promise<number> {
    const db = getDb(this.connection);
    const active = await db.query.authSessions.findMany({
      where: and(eq(authSessions.userId, userId), eq(authSessions.status, "active")),
    });
    if (active.length === 0) return 0;
    const now = new Date().toISOString();
    await db.update(authSessions).set({ status: "revoked", revokedAt: now, revocationReason: reason }).where(and(eq(authSessions.userId, userId), eq(authSessions.status, "active")));
    await this.audit(db, userId, "auth.sessions.revoked_all", userId, correlationId);
    return active.length;
  }

  private async audit(
    db: ReturnType<typeof getDb>,
    actorId: string,
    action: string,
    resourceId: string,
    correlationId: string,
  ): Promise<void> {
    await db.insert(auditEvents).values({
      id: crypto.randomUUID(),
      actorId,
      action,
      resourceType: "auth_session",
      resourceId,
      outcome: "success",
      correlationId,
      origin: "connect-api",
    });
  }
}

