import type { CloudObject, CloudSpace, CloudUpload } from "../domain/cloud";

export interface StoredObject { body:ReadableStream<Uint8Array>; size:number; etag:string; }
export interface ObjectStorageProvider { readonly provider:string; put(key:string,upload:CloudUpload):Promise<void>; get(key:string):Promise<StoredObject|null>; delete(key:string):Promise<void>; }
export interface CloudRepository {
  ensurePersonalSpace(userId:string,quotaBytes:number):Promise<CloudSpace>;
  registerObject(space:CloudSpace,userId:string,upload:CloudUpload,provider:string,storageKey:string,correlationId:string):Promise<CloudObject>;
  findObject(objectId:string):Promise<CloudObject|null>;
  releaseObject(objectId:string,userId:string,correlationId:string):Promise<void>;
}
