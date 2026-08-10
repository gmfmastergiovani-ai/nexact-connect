export type CloudScopeType = "user" | "organization" | "workspace" | "project";
export interface CloudSpace { id:string; scopeType:CloudScopeType; scopeId:string; product:string; name:string; quotaBytes:number; usedBytes:number; status:string; version:number; }
export interface CloudObject { id:string; cloudSpaceId:string; provider:string; storageKey:string; sizeBytes:number; checksumSha256:string; mimeType:string; status:string; createdAt:string; }
export interface CloudUpload { bytes:Uint8Array; mimeType:string; extension:string; checksumSha256:string; }
export interface CloudFolder { id:string; cloudSpaceId:string; parentFolderId:string|null; name:string; status:string; version:number; createdAt:string; updatedAt:string; }
export interface CloudFile { id:string; displayName:string; mimeType:string; extension:string; sizeBytes:number; checksumSha256:string; folderId:string|null; currentObjectId:string; status:string; version:number; createdAt:string; updatedAt:string; trashedAt:string|null; }
export interface CloudFileVersion { id:string; fileId:string; objectId:string; versionNumber:number; sizeBytes:number; checksumSha256:string; mimeType:string; reason:string; createdByUserId:string; createdAt:string; }
