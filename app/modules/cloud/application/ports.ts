import type { CloudFile, CloudFileVersion, CloudFolder, CloudMetadata, CloudObject, CloudSpace, CloudUpload, CloudVersionOrigin } from "../domain/cloud";

export type CatalogSort = "name" | "createdAt" | "updatedAt" | "size" | "type";
export interface CatalogQuery { folderId?:string|null; query?:string; trashed?:boolean; extension?:string; mimeType?:string; ownerUserId?:string; tag?:string; createdFrom?:string; createdTo?:string; sort?:CatalogSort; direction?:"asc"|"desc"; limit?:number; cursor?:string|null; }
export interface CatalogPage<T> { items:T[]; nextCursor:string|null; }
export interface VersionPage { items:CloudFileVersion[]; nextCursor:string|null; currentVersionId:string|null; currentRevisionId:string|null; }
export interface VersionMutation { file:CloudFile; version:CloudFileVersion; replayed?:boolean; }

export interface StoredObject { body:ReadableStream<Uint8Array>; size:number; etag:string; }
export interface ObjectStorageProvider { readonly provider:string; put(key:string,upload:CloudUpload):Promise<void>; get(key:string):Promise<StoredObject|null>; stat(key:string):Promise<{size:number;checksumSha256:string|null}|null>; delete(key:string):Promise<void>; }
export interface CloudRepository {
  ensurePersonalSpace(userId:string,quotaBytes:number):Promise<CloudSpace>;
  findSpace(spaceId:string):Promise<CloudSpace|null>;
  registerObject(space:CloudSpace,userId:string,upload:CloudUpload,provider:string,storageKey:string,correlationId:string):Promise<CloudObject>;
  findObject(objectId:string):Promise<CloudObject|null>;
  releaseObject(objectId:string,userId:string,correlationId:string):Promise<void>;
  listFolders(spaceId:string,input:CatalogQuery):Promise<CatalogPage<CloudFolder>>;
  findFolder(spaceId:string,folderId:string,includeTrashed?:boolean):Promise<CloudFolder|null>;
  folderDepth(spaceId:string,folderId:string|null):Promise<number>;
  folderSubtreeHeight(spaceId:string,folderId:string):Promise<number>;
  breadcrumb(spaceId:string,folderId:string|null):Promise<CloudFolder[]>;
  createFolder(spaceId:string,userId:string,parentFolderId:string|null,input:{name:string;description?:string|null;folderType?:string;metadata?:CloudMetadata},correlationId:string):Promise<CloudFolder>;
  updateFolder(spaceId:string,userId:string,folderId:string,input:{name?:string;description?:string|null;parentFolderId?:string|null;metadata?:CloudMetadata;expectedVersion?:number;action?:"trash"|"restore"},correlationId:string):Promise<CloudFolder>;
  listFiles(spaceId:string,input:CatalogQuery):Promise<CatalogPage<CloudFile>>;
  findFile(spaceId:string,fileId:string):Promise<CloudFile|null>;
  createLogicalFile(spaceId:string,userId:string,object:CloudObject,upload:CloudUpload&{originalName:string;displayName:string},folderId:string|null,correlationId:string,options?:{origin?:CloudVersionOrigin;metadata?:CloudMetadata}):Promise<CloudFile>;
  updateLogicalFile(spaceId:string,userId:string,fileId:string,input:{name?:string;folderId?:string|null;metadata?:CloudMetadata;expectedVersion?:number;action?:"trash"|"restore"},correlationId:string):Promise<CloudFile>;
  copyLogicalFile(spaceId:string,userId:string,fileId:string,targetFolderId:string|null,name:string|undefined,correlationId:string):Promise<CloudFile>;
  listVersions(spaceId:string,fileId:string,limit:number,cursor?:string|null):Promise<VersionPage>;
  findVersion(spaceId:string,fileId:string,versionId:string):Promise<CloudFileVersion|null>;
  appendVersion(spaceId:string,userId:string,fileId:string,object:CloudObject,expectedRevision:string,comment:string|null,origin:CloudVersionOrigin,correlationId:string):Promise<VersionMutation>;
  restoreVersion(spaceId:string,userId:string,fileId:string,versionId:string,expectedRevision:string,comment:string|null,origin:CloudVersionOrigin,correlationId:string):Promise<VersionMutation>;
  recordVersionDownload(userId:string,fileId:string,versionId:string,correlationId:string):Promise<void>;
  recordVersionConflict(spaceId:string,userId:string,fileId:string,expectedRevision:string,currentRevision:string|null,correlationId:string):Promise<void>;
  synchronizeFile(spaceId:string,userId:string,input:{clientId:string;idempotencyKey:string;operation:"rename"|"move"|"trash"|"restore";fileId:string;expectedVersion:number;name?:string;folderId?:string|null},correlationId:string):Promise<{file:CloudFile;replayed:boolean}>;
  listObjects(spaceId:string):Promise<CloudObject[]>;
  reconciliationInventory(spaceId:string):Promise<{orphanObjectIds:string[];stuckOperationIds:string[]}>;
  recordIntegrity(spaceId:string,userId:string,result:{checkedObjects:number;missingObjects:number;mismatchedObjects:number;details:Array<{objectId:string;issue:string}>},correlationId:string):Promise<{id:string;status:string}>;
  createShare(spaceId:string,userId:string,fileId:string,input:{granteeUserId:string;permission:"view"|"download"|"edit"|"manage";expiresAt?:string|null},correlationId:string):Promise<Record<string,unknown>>;
  listShares(spaceId:string,fileId:string):Promise<Array<Record<string,unknown>>>;
  revokeShare(spaceId:string,userId:string,shareId:string,correlationId:string):Promise<void>;
  listSharedFiles(userId:string):Promise<CloudFile[]>;
  findSharedFile(userId:string,fileId:string,required:"view"|"download"):Promise<CloudFile|null>;
  beginUpload(spaceId:string,userId:string,clientId:string,idempotencyKey:string,checksumSha256:string,correlationId:string):Promise<{fileId:string|null;replayed:boolean}>;
  completeUpload(spaceId:string,userId:string,clientId:string,idempotencyKey:string,fileId:string,correlationId:string):Promise<void>;
  failUpload(spaceId:string,userId:string,clientId:string,idempotencyKey:string,errorCode:string,correlationId:string):Promise<void>;
  recordDownloadAccess(userId:string,fileId:string,correlationId:string,shared:boolean):Promise<void>;
}
