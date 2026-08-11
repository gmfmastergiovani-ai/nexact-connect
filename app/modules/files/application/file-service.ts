import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { FileContextType } from "../domain/file";
import type { FileMetadataRepositoryPort } from "./ports";
import { event, type DomainEvent, type EventPublisherPort } from "@/app/core/events/domain-event";
import type { CloudService } from "@/app/modules/cloud/application/cloud-service";
import { validateCloudFile } from "@/app/modules/cloud/application/upload-policy";
import type { CloudObject } from "@/app/modules/cloud/domain/cloud";

export class FileService {
  constructor(private readonly repository: FileMetadataRepositoryPort, private readonly cloud: CloudService, private readonly events?:EventPublisherPort) {}

  async upload(userId: string, contextType: FileContextType, contextId: string, file: File, correlationId: string, idempotencyKey?:string|null) {
    if (!(["project", "conversation", "group", "community_message", "community_discussion", "community_reply"] as string[]).includes(contextType) || !contextId) throw new ValidationError("Contexto de arquivo inválido");
    await this.repository.authorizeContext(userId, contextType, contextId);
    const upload = await validateCloudFile(file);
    const clientId=`connect:${contextType}:${contextId}`;
    if(idempotencyKey){const claim=await this.cloud.claimUpload(userId,clientId,idempotencyKey,upload.checksumSha256,correlationId);if(claim.fileId){const replay=await this.repository.findAuthorized(claim.fileId,userId);if(replay)return replay;throw new ValidationError("Resultado idempotente indisponível neste contexto");}}
    let object:CloudObject|null=null;
    let created:Awaited<ReturnType<FileMetadataRepositoryPort["create"]>>;
    try {
      object=await this.cloud.store(userId,upload,correlationId);
      created=await this.repository.create(userId, contextType, contextId, upload, object, correlationId);
      if(idempotencyKey)await this.cloud.completeClaimedUpload(userId,clientId,idempotencyKey,created.id,correlationId);
    } catch (error) {
      if(object)await this.cloud.remove(object.id,userId,correlationId).catch(() => undefined);
      if(idempotencyKey)await this.cloud.failClaimedUpload(userId,clientId,idempotencyKey,error instanceof Error?error.name:"INTERNAL_ERROR",correlationId);
      throw error;
    }
    const eventContextType:DomainEvent["contextType"]=contextType.startsWith("community_")?"community":contextType as "project"|"conversation"|"group";
    await this.events?.publish(event({id:`FileShared:${created.id}`,type:"FileShared",aggregateId:created.id,actorUserId:userId,correlationId,contextType:eventContextType,contextId}));
    return created;
  }

  list = (userId: string, contextType?: FileContextType, contextId?: string) => this.repository.list(userId, contextType, contextId);

  async metadata(fileId: string, userId: string) {
    const file = await this.repository.findAuthorized(fileId,userId);
    if (!file) throw new NotFoundError("File");
    return file;
  }

  async download(fileId: string, userId: string, correlationId: string) {
    const file = await this.repository.findAuthorized(fileId, userId);
    if (!file) throw new NotFoundError("File");
    const {stored:object} = await this.cloud.get(file.currentObjectId);
    await this.repository.recordDownload(fileId, userId, correlationId);
    return { file, object };
  }

  async remove(fileId: string, userId: string, correlationId: string) {
    const file = await this.repository.softDelete(fileId, userId, correlationId);
    const eventContextType:DomainEvent["contextType"]=file.contextType.startsWith("community_")?"community":file.contextType as "project"|"conversation"|"group";
    await this.events?.publish(event({id:`FileRemoved:${correlationId}`,type:"FileRemoved",aggregateId:fileId,actorUserId:userId,correlationId,contextType:eventContextType,contextId:file.contextId}));
    await this.cloud.remove(file.currentObjectId,userId,correlationId);
    return { id: file.id, deleted: true as const };
  }
}
