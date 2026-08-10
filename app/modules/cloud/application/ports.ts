import type { CloudFile, CloudFileVersion, CloudFolder, CloudObject, CloudSpace, CloudUpload } from "../domain/cloud";

export interface StoredObject { body:ReadableStream<Uint8Array>; size:number; etag:string; }
export interface ObjectStorageProvider { readonly provider:string; put(key:string,upload:CloudUpload):Promise<void>; get(key:string):Promise<StoredObject|null>; stat(key:string):Promise<{size:number;checksumSha256:string|null}|null>; delete(key:string):Promise<void>; }
export interface CloudRepository {
  ensurePersonalSpace(userId:string,quotaBytes:number):Promise<CloudSpace>;
  registerObject(space:CloudSpace,userId:string,upload:CloudUpload,provider:string,storageKey:string,correlationId:string):Promise<CloudObject>;
  findObject(objectId:string):Promise<CloudObject|null>;
  releaseObject(objectId:string,userId:string,correlationId:string):Promise<void>;
  listFolders(spaceId:string,parentFolderId:string|null,trashed:boolean):Promise<CloudFolder[]>;
  createFolder(spaceId:string,userId:string,parentFolderId:string|null,name:string,correlationId:string):Promise<CloudFolder>;
  updateFolder(spaceId:string,userId:string,folderId:string,input:{name?:string;parentFolderId?:string|null;action?:"trash"|"restore"},correlationId:string):Promise<CloudFolder>;
  listFiles(spaceId:string,input:{folderId?:string|null;query?:string;trashed?:boolean}):Promise<CloudFile[]>;
  findFile(spaceId:string,fileId:string):Promise<CloudFile|null>;
  createLogicalFile(spaceId:string,userId:string,object:CloudObject,upload:CloudUpload&{originalName:string;displayName:string},folderId:string|null,correlationId:string):Promise<CloudFile>;
  updateLogicalFile(spaceId:string,userId:string,fileId:string,input:{name?:string;folderId?:string|null;action?:"trash"|"restore"},correlationId:string):Promise<CloudFile>;
  listVersions(spaceId:string,fileId:string):Promise<CloudFileVersion[]>;
  appendVersion(spaceId:string,userId:string,fileId:string,object:CloudObject,expectedVersion:number,reason:string,correlationId:string):Promise<CloudFile>;
  restoreVersion(spaceId:string,userId:string,fileId:string,versionId:string,expectedVersion:number,correlationId:string):Promise<CloudFile>;
  synchronizeFile(spaceId:string,userId:string,input:{clientId:string;idempotencyKey:string;operation:"rename"|"move"|"trash"|"restore";fileId:string;expectedVersion:number;name?:string;folderId?:string|null},correlationId:string):Promise<{file:CloudFile;replayed:boolean}>;
  listObjects(spaceId:string):Promise<CloudObject[]>;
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
