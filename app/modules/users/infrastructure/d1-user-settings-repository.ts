import { and, desc, eq } from "drizzle-orm";
import type { UserSettingsRepository } from "../application/ports";
import type { ConnectProfileInput, PresenceInput, UserPreferencesInput } from "../domain/user-settings";
import { getDb } from "@/db";
import { auditEvents, authSessions, connectProfiles, organizationMemberships, organizations, userDevices, userPreferences, userPresence, userProfiles } from "@/db/schema";

function parseJson<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

export class D1UserSettingsRepository implements UserSettingsRepository {
  constructor(private readonly connection: D1Database) {}

  async getProfile(userId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    const identity = await db.select().from(userProfiles).where(eq(userProfiles.id, userId)).get();
    const profile = await db.select().from(connectProfiles).where(eq(connectProfiles.userId, userId)).get();
    return {
      identity: identity
        ? { id: identity.id, displayName: identity.displayName, email: identity.email, avatarUrl: identity.avatarUrl, locale: identity.locale }
        : null,
      connect: profile
        ? { professionalTitle: profile.professionalTitle, professionalBio: profile.professionalBio, specialties: parseJson<string[]>(profile.specialtiesJson, []), availability: profile.availability, preferredLocale: profile.preferredLocale, timezone: profile.timezone, updatedAt: profile.updatedAt }
        : null,
    };
  }

  async updateProfile(userId: string, patch: ConnectProfileInput, correlationId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    const values: Partial<typeof connectProfiles.$inferInsert> = { updatedAt: new Date().toISOString() };
    if (patch.professionalTitle !== undefined) values.professionalTitle = patch.professionalTitle.trim();
    if (patch.professionalBio !== undefined) values.professionalBio = patch.professionalBio.trim();
    if (patch.specialties !== undefined) values.specialtiesJson = JSON.stringify([...new Set(patch.specialties.map((item) => item.trim()).filter(Boolean))]);
    if (patch.availability !== undefined) values.availability = patch.availability;
    if (patch.preferredLocale !== undefined) values.preferredLocale = patch.preferredLocale;
    if (patch.timezone !== undefined) values.timezone = patch.timezone;
    await db.update(connectProfiles).set(values).where(eq(connectProfiles.userId, userId));
    await this.audit(db, userId, "user.profile.updated", userId, correlationId);
    return this.getProfile(userId);
  }

  async getPreferences(userId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    const row = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();
    if (!row) return {};
    return { theme: row.theme, language: row.language, accessibility: parseJson(row.accessibilityJson, {}), notifications: parseJson(row.notificationsJson, {}), privacy: parseJson(row.privacyJson, {}), interface: parseJson(row.interfaceJson, {}), homePage: row.homePage, updatedAt: row.updatedAt };
  }

  async updatePreferences(userId: string, patch: UserPreferencesInput, correlationId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    const values: Partial<typeof userPreferences.$inferInsert> = { updatedAt: new Date().toISOString() };
    if (patch.theme !== undefined) values.theme = patch.theme;
    if (patch.language !== undefined) values.language = patch.language;
    if (patch.accessibility !== undefined) values.accessibilityJson = JSON.stringify(patch.accessibility);
    if (patch.notifications !== undefined) values.notificationsJson = JSON.stringify(patch.notifications);
    if (patch.privacy !== undefined) values.privacyJson = JSON.stringify(patch.privacy);
    if (patch.interface !== undefined) values.interfaceJson = JSON.stringify(patch.interface);
    if (patch.homePage !== undefined) values.homePage = patch.homePage;
    await db.update(userPreferences).set(values).where(eq(userPreferences.userId, userId));
    await this.audit(db, userId, "user.preferences.updated", userId, correlationId);
    return this.getPreferences(userId);
  }

  async getPresence(userId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    return (await db.select().from(userPresence).where(eq(userPresence.userId, userId)).get()) ?? {};
  }

  async updatePresence(userId: string, input: PresenceInput, correlationId: string) {
    const db = getDb(this.connection);
    await this.ensureDefaults(userId);
    const now = new Date().toISOString();
    await db.update(userPresence).set({ state: input.state, statusMessage: input.statusMessage, visible: input.visible ?? input.state !== "invisible", lastActiveAt: now, updatedAt: now }).where(eq(userPresence.userId, userId));
    await this.audit(db, userId, "user.presence.updated", userId, correlationId);
    return this.getPresence(userId);
  }

  async listOrganizations(userId: string) {
    const db = getDb(this.connection);
    return db.select({ id: organizations.id, name: organizations.name, kind: organizations.kind, countryCode: organizations.countryCode, role: organizationMemberships.role, status: organizationMemberships.status }).from(organizationMemberships).innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id)).where(and(eq(organizationMemberships.userId, userId), eq(organizationMemberships.status, "active")));
  }

  async listSessions(userId: string) {
    const db = getDb(this.connection);
    return db.select({ id: authSessions.id, status: authSessions.status, expiresAt: authSessions.expiresAt, lastActivityAt: authSessions.lastActivityAt, createdAt: authSessions.createdAt, device: { id: userDevices.id, platform: userDevices.platform, clientName: userDevices.clientName, trusted: userDevices.trusted, lastSeenAt: userDevices.lastSeenAt } }).from(authSessions).leftJoin(userDevices, eq(authSessions.deviceId, userDevices.id)).where(eq(authSessions.userId, userId)).orderBy(desc(authSessions.lastActivityAt));
  }

  private async ensureDefaults(userId: string): Promise<void> {
    const db = getDb(this.connection);
    const profile = await db.select({ userId: connectProfiles.userId }).from(connectProfiles).where(eq(connectProfiles.userId, userId)).get();
    if (!profile) await db.insert(connectProfiles).values({ userId });
    const preferences = await db.select({ userId: userPreferences.userId }).from(userPreferences).where(eq(userPreferences.userId, userId)).get();
    if (!preferences) await db.insert(userPreferences).values({ userId });
    const presence = await db.select({ userId: userPresence.userId }).from(userPresence).where(eq(userPresence.userId, userId)).get();
    if (!presence) await db.insert(userPresence).values({ userId });
  }

  private async audit(db: ReturnType<typeof getDb>, actorId: string, action: string, resourceId: string, correlationId: string) {
    await db.insert(auditEvents).values({ id: crypto.randomUUID(), actorId, action, resourceType: "user_settings", resourceId, outcome: "success", correlationId, origin: "connect-api" });
  }
}

