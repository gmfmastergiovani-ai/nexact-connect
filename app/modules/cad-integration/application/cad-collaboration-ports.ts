import type { CadClientEventType, CadCollaboratorPresence, CadEventClassification } from "../domain/cad-collaboration";

export interface CadPresenceRecordInput {
  cadSessionId: string;
  authSessionId: string;
  userId: string;
  applicationInstanceId: string;
  applicationVersion: string;
  workspaceId: string;
  projectId: string;
  fileId: string | null;
}

export interface CadOperationalEventInput {
  cadSessionId: string;
  userId: string;
  workspaceId: string;
  projectId: string;
  fileId: string | null;
  eventType: CadClientEventType;
  classification: CadEventClassification;
  idempotencyKey: string;
  requestFingerprint: string;
  metadata: Readonly<Record<string, string | number | boolean | null>>;
  clientOccurredAt: string | null;
}

export interface CadCollaborationRepository {
  heartbeat(input: CadPresenceRecordInput): Promise<{ connectedAt:string;lastSeenAt:string;expiresAt:string }>;
  endPresence(authSessionId: string, userId: string): Promise<void>;
  listPresence(projectId: string, fileId?: string | null): Promise<CadCollaboratorPresence[]>;
  fileBelongsToProject(fileId: string, projectId: string, workspaceId: string): Promise<boolean>;
  recordEvent(input: CadOperationalEventInput): Promise<{ id:string;classification:CadEventClassification;receivedAt:string;replayed:boolean }>;
}

