import { AppError, NotFoundError } from "@/app/core/http/errors";
import type { CloudUpload } from "../domain/cloud";
import type { CloudRepository, ObjectStorageProvider } from "./ports";
import { normalizeCloudName, validateCloudFile } from "./upload-policy";

export class CloudService {
  constructor(private readonly repository:CloudRepository,private readonly storage:ObjectStorageProvider,private readonly defaultQuotaBytes:number) {}
  usage=(userId:string)=>this.repository.ensurePersonalSpace(userId,this.defaultQuotaBytes);
  async store(userId:string,upload:CloudUpload,correlationId:string){
    const space=await this.repository.ensurePersonalSpace(userId,this.defaultQuotaBytes);
    if(space.usedBytes+upload.bytes.byteLength>space.quotaBytes) throw new AppError("CLOUD_QUOTA_EXCEEDED","Cloud quota exceeded",409,{quotaBytes:space.quotaBytes,usedBytes:space.usedBytes});
    const key=`cloud/${space.id}/${crypto.randomUUID()}.${upload.extension}`;
    await this.storage.put(key,upload);
    try{return await this.repository.registerObject(space,userId,upload,this.storage.provider,key,correlationId);}catch(error){await this.storage.delete(key).catch(()=>undefined);throw error;}
  }
  async get(objectId:string){const object=await this.repository.findObject(objectId);if(!object)throw new NotFoundError("Cloud object");const stored=await this.storage.get(object.storageKey);if(!stored)throw new AppError("CLOUD_INTEGRITY_ERROR","Cloud object content is unavailable",409);return {object,stored};}
  async remove(objectId:string,userId:string,correlationId:string){const object=await this.repository.findObject(objectId);if(!object)return;await this.storage.delete(object.storageKey);await this.repository.releaseObject(objectId,userId,correlationId);}
  async list(userId:string,input:{folderId?:string|null;query?:string;trashed?:boolean}){const space=await this.usage(userId);return {space,folders:await this.repository.listFolders(space.id,input.folderId??null,Boolean(input.trashed)),files:await this.repository.listFiles(space.id,input)};}
  async upload(userId:string,file:File,folderId:string|null,correlationId:string){const upload=await validateCloudFile(file),object=await this.store(userId,upload,correlationId),space=await this.usage(userId);try{return await this.repository.createLogicalFile(space.id,userId,object,upload,folderId,correlationId);}catch(error){await this.remove(object.id,userId,correlationId).catch(()=>undefined);throw error;}}
  async createFolder(userId:string,name:string,parentFolderId:string|null,correlationId:string){const normalized=normalizeCloudName(name);if(!normalized)throw new AppError("VALIDATION_ERROR","Folder name is required",400);const space=await this.usage(userId);return this.repository.createFolder(space.id,userId,parentFolderId,normalized,correlationId);}
  async updateFolder(userId:string,folderId:string,input:{name?:string;parentFolderId?:string|null;action?:"trash"|"restore"},correlationId:string){const name=input.name===undefined?undefined:normalizeCloudName(input.name);if(input.name!==undefined&&!name)throw new AppError("VALIDATION_ERROR","Folder name is required",400);const space=await this.usage(userId);return this.repository.updateFolder(space.id,userId,folderId,{...input,...(name!==undefined?{name}:{})},correlationId);}
  async updateFile(userId:string,fileId:string,input:{name?:string;folderId?:string|null;action?:"trash"|"restore"},correlationId:string){const name=input.name===undefined?undefined:normalizeCloudName(input.name);if(input.name!==undefined&&!name)throw new AppError("VALIDATION_ERROR","File name is required",400);const space=await this.usage(userId);return this.repository.updateLogicalFile(space.id,userId,fileId,{...input,...(name!==undefined?{name}:{})},correlationId);}
  async download(userId:string,fileId:string){const space=await this.usage(userId),file=await this.repository.findFile(space.id,fileId);if(!file||file.status!=="active")throw new NotFoundError("Cloud file");const {stored}=await this.get(file.currentObjectId);return {file,stored};}
  async versions(userId:string,fileId:string){const space=await this.usage(userId);return this.repository.listVersions(space.id,fileId);}
  async uploadVersion(userId:string,fileId:string,file:File,expectedVersion:number,reason:string,correlationId:string){if(!Number.isInteger(expectedVersion)||expectedVersion<1)throw new AppError("VALIDATION_ERROR","expectedVersion is required",400);const upload=await validateCloudFile(file),object=await this.store(userId,upload,correlationId),space=await this.usage(userId);try{return await this.repository.appendVersion(space.id,userId,fileId,object,expectedVersion,reason.trim().slice(0,120)||"upload",correlationId);}catch(error){await this.remove(object.id,userId,correlationId).catch(()=>undefined);throw error;}}
  async restoreVersion(userId:string,fileId:string,versionId:string,expectedVersion:number,correlationId:string){if(!Number.isInteger(expectedVersion)||expectedVersion<1)throw new AppError("VALIDATION_ERROR","expectedVersion is required",400);const space=await this.usage(userId);return this.repository.restoreVersion(space.id,userId,fileId,versionId,expectedVersion,correlationId);}
}
