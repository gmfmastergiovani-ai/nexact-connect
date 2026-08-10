import { AppError, NotFoundError } from "@/app/core/http/errors";
import type { CloudUpload } from "../domain/cloud";
import type { CloudRepository, ObjectStorageProvider } from "./ports";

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
}
