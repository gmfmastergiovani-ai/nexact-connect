export type FileContextType = "project" | "conversation" | "group";

export interface LogicalFileView {
  id: string;
  ownerUserId: string;
  ownerName: string;
  originalName: string;
  displayName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  checksumSha256: string;
  storageProvider: string;
  storageKey: string;
  currentObjectId: string;
  contextType: FileContextType;
  contextId: string;
  createdAt: string;
}
export interface ValidatedUpload {
  originalName: string;
  displayName: string;
  mimeType: string;
  extension: string;
  bytes: Uint8Array;
  checksumSha256: string;
}
