import { ValidationError } from "@/app/core/http/errors";
import { PRESENCE_STATES, THEMES, type ConnectProfileInput, type PresenceInput, type UserPreferencesInput } from "../domain/user-settings";
import type { UserSettingsRepository } from "./ports";

export class UserSettingsService {
  constructor(private readonly repository: UserSettingsRepository) {}

  profile(userId: string) {
    return this.repository.getProfile(userId);
  }

  updateProfile(userId: string, patch: ConnectProfileInput, correlationId: string) {
    if (patch.professionalTitle && patch.professionalTitle.length > 100) throw new ValidationError("Professional title is too long");
    if (patch.professionalBio && patch.professionalBio.length > 1000) throw new ValidationError("Professional bio is too long");
    if (patch.specialties && (patch.specialties.length > 20 || patch.specialties.some((item) => item.length > 60))) {
      throw new ValidationError("Specialties exceed allowed limits");
    }
    if (patch.timezone) {
      try { Intl.DateTimeFormat("en", { timeZone: patch.timezone }); } catch { throw new ValidationError("Invalid timezone"); }
    }
    return this.repository.updateProfile(userId, patch, correlationId);
  }

  preferences(userId: string) {
    return this.repository.getPreferences(userId);
  }

  updatePreferences(userId: string, patch: UserPreferencesInput, correlationId: string) {
    if (patch.theme && !THEMES.includes(patch.theme)) throw new ValidationError("Invalid theme");
    return this.repository.updatePreferences(userId, patch, correlationId);
  }

  presence(userId: string) {
    return this.repository.getPresence(userId);
  }

  updatePresence(userId: string, input: PresenceInput, correlationId: string) {
    if (!PRESENCE_STATES.includes(input.state)) throw new ValidationError("Invalid presence state");
    if (input.statusMessage && input.statusMessage.length > 120) throw new ValidationError("Status message is too long");
    return this.repository.updatePresence(userId, input, correlationId);
  }
}

