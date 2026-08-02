export const THEMES = ["system", "light", "dark"] as const;
export const PRESENCE_STATES = ["online", "away", "busy", "invisible", "offline"] as const;

export interface ConnectProfileInput {
  professionalTitle?: string;
  professionalBio?: string;
  specialties?: string[];
  availability?: string;
  preferredLocale?: string;
  timezone?: string;
}

export interface UserPreferencesInput {
  theme?: (typeof THEMES)[number];
  language?: string;
  accessibility?: Record<string, boolean | string>;
  notifications?: Record<string, boolean | string>;
  privacy?: Record<string, boolean | string>;
  interface?: Record<string, boolean | string | number>;
  homePage?: string;
}

export interface PresenceInput {
  state: (typeof PRESENCE_STATES)[number];
  statusMessage?: string | null;
  visible?: boolean;
}

