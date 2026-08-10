import type { FileContextType, LogicalFileView, ValidatedUpload } from "../domain/file";

export interface FileMetadataRepositoryPort {
  authorizeContext(userId: string, contextType: FileContextType, contextId: string): Promise<void>;
  create(userId: string, contextType: FileContextType, contextId: string, upload: ValidatedUpload, object: { id:string; cloudSpaceId:string; provider:string; storageKey:string }, correlationId: string): Promise<LogicalFileView>;
  list(userId: string, contextType?: FileContextType, contextId?: string): Promise<LogicalFileView[]>;
  findAuthorized(fileId: string, userId: string): Promise<LogicalFileView | null>;
  softDelete(fileId: string, userId: string, correlationId: string): Promise<LogicalFileView>;
  recordDownload(fileId: string, userId: string, correlationId: string): Promise<void>;
}
