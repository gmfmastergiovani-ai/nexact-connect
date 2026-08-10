export type CloudScopeType = "user" | "organization" | "workspace" | "project";
export interface CloudSpace { id:string; scopeType:CloudScopeType; scopeId:string; product:string; name:string; quotaBytes:number; usedBytes:number; status:string; version:number; }
export interface CloudObject { id:string; cloudSpaceId:string; provider:string; storageKey:string; sizeBytes:number; checksumSha256:string; mimeType:string; status:string; createdAt:string; }
export interface CloudUpload { bytes:Uint8Array; mimeType:string; extension:string; checksumSha256:string; }
