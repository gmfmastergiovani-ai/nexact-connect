import type { FileContextType, LogicalFileView, ValidatedUpload } from "../domain/file";

export interface StoredObject {
  body: ReadableStream<Uint8Array>;
  size: number;
  etag: string;
}
export interface FileStoragePort {
  readonly provider: string;
  put(key: string, upload: ValidatedUpload): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
}

export interface FileMetadataRepositoryPort {
  authorizeContext(userId: string, contextType: FileContextType, contextId: string): Promise<void>;
  create(userId: string, contextType: FileContextType, contextId: string, upload: ValidatedUpload, storageProvider: string, storageKey: string, correlationId: string): Promise<LogicalFileView>;
  list(userId: string, contextType?: FileContextType, contextId?: string): Promise<LogicalFileView[]>;
  findAuthorized(fileId: string, userId: string): Promise<LogicalFileView | null>;
  softDelete(fileId: string, userId: string, correlationId: string): Promise<LogicalFileView>;
  recordDownload(fileId: string, userId: string, correlationId: string): Promise<void>;
}
