import { AppError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { CloudService } from "@/app/modules/cloud/application/cloud-service";
import type { ProjectRepository } from "@/app/modules/projects/application/ports";
import type { CadAuthenticatedSession, CadIntegrationRepository } from "./ports";
import type { CadCloudBindingRepository } from "./cad-cloud-ports";
import { deriveCadCloudState, type CadCloudStatus } from "../domain/cad-cloud";
import { cadProjectAllowsRemoteWrites } from "../domain/cad-integration";

const IDENTITY=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA256=/^[0-9a-f]{64}$/i;
const assertDnx=(file:File)=>{if(file.name.toLowerCase().split(".").at(-1)!=="dnx"||file.type.toLowerCase()!=="application/vnd.nexact.dnx+json")throw new ValidationError("Only a native DNX document may be associated or published");};

export class CadCloudService {
  constructor(private readonly bindings:CadCloudBindingRepository,private readonly cad:CadIntegrationRepository,private readonly projects:ProjectRepository,private readonly cloud:CloudService){}

  async associate(session:CadAuthenticatedSession,input:{localFileIdentity:string;file:File;idempotencyKey:string},correlationId:string){
    this.validateIdentity(input.localFileIdentity);this.validateKey(input.idempotencyKey);assertDnx(input.file);
    const context=await this.requireWritableContext(session),existing=await this.bindings.findByLocalIdentity(session.userId,session.cad.applicationInstanceId,input.localFileIdentity);
    if(existing){if(existing.projectId!==context.projectId||existing.workspaceId!==context.workspaceId)throw new AppError("CAD_BINDING_CONFLICT","This local document is bound to another Project",409);const file=await this.cloud.file(session.userId,existing.cloudFileId);return{binding:existing,file,replayed:true};}
    const file=await this.cloud.upload(session.userId,input.file,context.cloudRootFolderId,correlationId,`cad-bind:${session.cad.applicationInstanceId}:${input.idempotencyKey}`,{origin:"nexactcad",metadata:{origin:"NEXACTCAD_DESKTOP",product:"NexactCAD",projectId:context.projectId,workspaceId:context.workspaceId}});
    if(!file.currentVersionId||!file.currentRevisionId)throw new AppError("CLOUD_INTEGRITY_ERROR","Initial DNX version is incomplete",409);
    const binding=await this.bindings.create({userId:session.userId,applicationInstanceId:session.cad.applicationInstanceId,localFileIdentity:input.localFileIdentity,workspaceId:context.workspaceId,projectId:context.projectId,cloudFileId:file.id,baseVersionId:file.currentVersionId,baseRevisionId:file.currentRevisionId,baseChecksumSha256:file.checksumSha256},correlationId);
    return{binding,file,replayed:false};
  }

  async importExisting(session:CadAuthenticatedSession,input:{localFileIdentity:string;cloudFileId:string;idempotencyKey:string},correlationId:string){
    this.validateIdentity(input.localFileIdentity);this.validateIdentity(input.cloudFileId);this.validateKey(input.idempotencyKey);
    const selected=await this.cad.getProjectContext(session.authSessionId);if(!selected)throw new AppError("CAD_PROJECT_CONTEXT_REQUIRED","Select the authorized Project before importing a DNX document",409);
    const project=await this.projects.findById(selected.projectId,session.userId);if(!project)throw new NotFoundError("CAD Cloud import");
    if(!await this.bindings.fileBelongsToProject(input.cloudFileId,project.id,project.workspaceId))throw new NotFoundError("CAD Cloud import");
    const existing=await this.bindings.findByLocalIdentity(session.userId,session.cad.applicationInstanceId,input.localFileIdentity);
    if(existing){if(existing.cloudFileId!==input.cloudFileId||existing.projectId!==project.id)throw new AppError("CAD_BINDING_CONFLICT","This local document identity belongs to another Cloud resource",409);return{binding:existing,file:await this.cloud.file(session.userId,existing.cloudFileId),replayed:true};}
    const file=await this.cloud.file(session.userId,input.cloudFileId);if(file.extension.toLowerCase()!=="dnx"||file.mimeType!=="application/vnd.nexact.dnx+json"||!file.currentVersionId||!file.currentRevisionId)throw new AppError("CAD_RESOURCE_UNAVAILABLE","The Cloud resource is not a current native DNX document",409);
    const binding=await this.bindings.create({userId:session.userId,applicationInstanceId:session.cad.applicationInstanceId,localFileIdentity:input.localFileIdentity,workspaceId:project.workspaceId,projectId:project.id,cloudFileId:file.id,baseVersionId:file.currentVersionId,baseRevisionId:file.currentRevisionId,baseChecksumSha256:file.checksumSha256},correlationId);
    return{binding,file,replayed:false};
  }

  async status(session:CadAuthenticatedSession,bindingId:string,input:{localChecksumSha256?:string|null;localChanged?:boolean},correlationId:string):Promise<CadCloudStatus>{
    const binding=await this.requireBinding(session,bindingId);await this.requireContextForBinding(session,binding.projectId,binding.workspaceId);const file=await this.cloud.file(session.userId,binding.cloudFileId);
    if(!file.currentVersionId||!file.currentRevisionId)throw new AppError("CLOUD_INTEGRITY_ERROR","DNX current version is incomplete",409);
    const checksum=input.localChecksumSha256?.trim().toLowerCase()||null;if(checksum&&!SHA256.test(checksum))throw new ValidationError("localChecksumSha256 must be a SHA-256 hex digest");
    const localChanged=input.localChanged??(checksum!==null&&checksum!==binding.baseChecksumSha256),remoteChanged=file.currentRevisionId!==binding.baseRevisionId;
    const state=deriveCadCloudState(localChanged,remoteChanged);
    await this.bindings.setState(binding.id,session.userId,state,correlationId,{projectId:binding.projectId,cloudFileId:file.id});
    return{binding:{...binding,state},state,currentVersionId:file.currentVersionId,currentRevisionId:file.currentRevisionId,currentVersionNumber:file.contentVersionNumber,currentChecksumSha256:file.checksumSha256,safeActions:state==="CONFLICT"?["DOWNLOAD_REMOTE_COPY","KEEP_LOCAL_COPY","PUBLISH_LOCAL_AFTER_CONFIRMATION"]:state==="REMOTE_AHEAD"?["DOWNLOAD_REMOTE_COPY","KEEP_LOCAL_COPY"]:[]};
  }

  async publish(session:CadAuthenticatedSession,bindingId:string,input:{file:File;baseRevisionId:string;expectedRevision:string;idempotencyKey:string;comment?:string|null;confirmRemoteOverride?:boolean},correlationId:string){
    this.validateKey(input.idempotencyKey);assertDnx(input.file);const binding=await this.requireBinding(session,bindingId);await this.requireContextForBinding(session,binding.projectId,binding.workspaceId,true);const requestChecksumSha256=await digest(input.file),receipt=await this.bindings.findPublication(binding.id,session.userId,input.idempotencyKey);
    if(receipt){if(receipt.checksumSha256!==requestChecksumSha256)throw new AppError("IDEMPOTENCY_CONFLICT","Idempotency key was used for different DNX content",409);const [file,version]=await Promise.all([this.cloud.file(session.userId,binding.cloudFileId),this.cloud.version(session.userId,binding.cloudFileId,receipt.versionId)]);return{binding,file,version,replayed:true};}
    if(input.baseRevisionId!==binding.baseRevisionId)throw new AppError("CAD_BINDING_REVISION_CONFLICT","The local binding base is stale",409,{baseRevisionId:binding.baseRevisionId});
    const current=await this.cloud.file(session.userId,binding.cloudFileId),remoteChanged=current.currentRevisionId!==binding.baseRevisionId;
    if(remoteChanged&&!input.confirmRemoteOverride){await this.bindings.setState(binding.id,session.userId,"CONFLICT",correlationId,{currentRevisionId:current.currentRevisionId});throw new AppError("CAD_SYNC_CONFLICT","The Cloud version changed; explicit conflict resolution is required",409,{currentRevisionId:current.currentRevisionId,currentVersionId:current.currentVersionId});}
    if(input.expectedRevision!==current.currentRevisionId)throw new AppError("CAD_SYNC_CONFLICT","The expected Cloud revision is stale",409,{currentRevisionId:current.currentRevisionId});
    await this.bindings.setState(binding.id,session.userId,"SYNCING",correlationId);
    try{const result=await this.cloud.uploadVersion(session.userId,binding.cloudFileId,input.file,input.expectedRevision,input.comment,"nexactcad",correlationId,`cad-publish:${binding.id}:${input.idempotencyKey}`);const updated=await this.bindings.advanceBase(binding.id,session.userId,binding.baseRevisionId,{versionId:result.version.id,revisionId:result.version.revisionId,checksumSha256:result.version.checksumSha256,idempotencyKey:input.idempotencyKey,requestChecksumSha256},correlationId);return{binding:updated,file:result.file,version:result.version,replayed:Boolean(result.replayed)};}catch(error){await this.bindings.setState(binding.id,session.userId,error instanceof AppError&&error.code==="CLOUD_VERSION_CONFLICT"?"CONFLICT":"ERROR",correlationId,{errorCode:error instanceof AppError?error.code:"INTERNAL_ERROR"});throw error;}
  }

  async history(session:CadAuthenticatedSession,bindingId:string,input:{limit?:number;cursor?:string|null}){const binding=await this.requireBinding(session,bindingId);await this.requireContextForBinding(session,binding.projectId,binding.workspaceId);return this.cloud.versions(session.userId,binding.cloudFileId,input);}
  async download(session:CadAuthenticatedSession,bindingId:string,versionId:string|null,correlationId:string){const binding=await this.requireBinding(session,bindingId);await this.requireContextForBinding(session,binding.projectId,binding.workspaceId);if(versionId)return this.cloud.downloadVersion(session.userId,binding.cloudFileId,versionId,correlationId);const current=await this.cloud.download(session.userId,binding.cloudFileId,correlationId);return{...current,version:null};}

  private async requireBinding(session:CadAuthenticatedSession,bindingId:string){if(!IDENTITY.test(bindingId))throw new NotFoundError("CAD Cloud binding");const binding=await this.bindings.find(session.userId,session.cad.applicationInstanceId,bindingId);if(!binding)throw new NotFoundError("CAD Cloud binding");return binding;}
  private async requireWritableContext(session:CadAuthenticatedSession){const selected=await this.cad.getProjectContext(session.authSessionId);if(!selected)throw new AppError("CAD_PROJECT_CONTEXT_REQUIRED","Select a Project before associating a DNX document",409);const project=await this.projects.findById(selected.projectId,session.userId);if(!project)throw new NotFoundError("Project");if(!cadProjectAllowsRemoteWrites(project.status,project.capabilities.edit))throw new AppError("CAD_PROJECT_READ_ONLY","The selected Project does not allow remote writes",403);if(!project.cloudRootFolderId)throw new AppError("CAD_PROJECT_CLOUD_UNAVAILABLE","The Project Cloud root is unavailable",409);return{projectId:project.id,workspaceId:project.workspaceId,cloudRootFolderId:project.cloudRootFolderId};}
  private async requireContextForBinding(session:CadAuthenticatedSession,projectId:string,workspaceId:string,writable=false){const context=await this.cad.getProjectContext(session.authSessionId);if(!context||context.projectId!==projectId)throw new NotFoundError("CAD Cloud binding");const project=await this.projects.findById(projectId,session.userId);if(!project||project.workspaceId!==workspaceId)throw new NotFoundError("CAD Cloud binding");if(writable&&!cadProjectAllowsRemoteWrites(project.status,project.capabilities.edit))throw new AppError("CAD_PROJECT_READ_ONLY","The Project no longer allows remote writes",403);return project;}
  private validateIdentity(value:string){if(!IDENTITY.test(value))throw new ValidationError("localFileIdentity must be a random UUID");}
  private validateKey(value:string){if(!value?.trim()||value.length>128)throw new ValidationError("Idempotency-Key must contain 1 to 128 characters");}
}
async function digest(file:File){const bytes=new Uint8Array(await file.arrayBuffer());return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).map(byte=>byte.toString(16).padStart(2,"0")).join("");}
