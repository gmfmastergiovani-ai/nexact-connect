export const CAD_PRESENCE_TTL_SECONDS = 90;
export const CAD_HEARTBEAT_INTERVAL_SECONDS = 30;
export const CAD_EVENT_RETENTION_DAYS = 30;

export const CAD_CLIENT_EVENT_TYPES = [
  "cad.project.opened",
  "cad.file.opened",
  "cad.file.synced",
  "cad.sync.conflict.detected",
] as const;

export const CAD_SERVER_DERIVED_EVENT_TYPES = [
  "cad.file.linked",
  "cad.version.published",
] as const;

export type CadClientEventType = (typeof CAD_CLIENT_EVENT_TYPES)[number];
export type CadEventClassification = "EPHEMERAL" | "OPERATIONAL";
export type CadPresenceStatus = "ACTIVE_IN_PROJECT";

export interface CadCollaboratorPresence {
  userId: string;
  displayName: string;
  applicationId: "nexactcad.desktop";
  sourceLabel: "NexactCAD Desktop";
  status: CadPresenceStatus;
  connectedAt: string;
  lastSeenAt: string;
  expiresAt: string;
  fileId: string | null;
  fileName: string | null;
  isCurrentUser: boolean;
}

export const classifyCadEvent = (eventType: CadClientEventType): CadEventClassification =>
  eventType === "cad.sync.conflict.detected" ? "OPERATIONAL" : "EPHEMERAL";
