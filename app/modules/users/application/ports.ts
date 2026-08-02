import type { ConnectProfileInput, PresenceInput, UserPreferencesInput } from "../domain/user-settings";

export interface UserSettingsRepository {
  getProfile(userId: string): Promise<Record<string, unknown>>;
  updateProfile(userId: string, patch: ConnectProfileInput, correlationId: string): Promise<Record<string, unknown>>;
  getPreferences(userId: string): Promise<Record<string, unknown>>;
  updatePreferences(userId: string, patch: UserPreferencesInput, correlationId: string): Promise<Record<string, unknown>>;
  getPresence(userId: string): Promise<Record<string, unknown>>;
  updatePresence(userId: string, input: PresenceInput, correlationId: string): Promise<Record<string, unknown>>;
  listOrganizations(userId: string): Promise<Record<string, unknown>[]>;
  listSessions(userId: string): Promise<Record<string, unknown>[]>;
}

