import { AppError,NotFoundError,ValidationError } from "@/app/core/http/errors";
import type { CloudService } from "@/app/modules/cloud/application/cloud-service";
import type { ProjectRepository } from "@/app/modules/projects/application/ports";
import { CAD_MINIMUM_CLIENT_VERSION } from "../domain/cad-integration";
import { connectResourcePath,parseNexactCadDeepLink,type NexactCadDeepLinkIntent } from "../domain/cad-deep-link";
import type { CadAuthenticatedSession } from "./ports";
import type { CadDeepLinkProjection,CadDeepLinkTechnicalReference } from "./cad-deep-link-ports";

export class CadDeepLinkService {
  constructor(private readonly projects:ProjectRepository,private readonly cloud:CloudService,private readonly projection:CadDeepLinkProjection){}
  async resolve(session:CadAuthenticatedSession,uri:string){let intent:NexactCadDeepLinkIntent;try{intent=parseNexactCadDeepLink(uri);}catch{throw new ValidationError("Malformed or unsupported NexactCAD deep link");}
    const project=await this.projects.findById(intent.projectId,session.userId);if(!project)throw new NotFoundError("Deep link resource");
    let fileId=intent.fileId??null,versionId=intent.versionId??null,resourceKind:string="project";
    if(intent.action==="open-technical-item"||intent.action==="open-review"||intent.action==="open-decision"){
      const ref=await this.reference(intent);if(!ref||ref.projectId!==project.id||!ref.fileId)throw new AppError("CAD_RESOURCE_UNAVAILABLE","This collaborative resource does not reference a CAD file",409);
      fileId=ref.fileId;versionId=ref.versionId;resourceKind=ref.resourceKind;
    }
    if(!fileId)return{intent,mode:"PROJECT" as const,project:this.project(project),file:null,version:null,readOnly:project.status==="archived",banner:project.status==="archived"?"Project archived — remote changes are unavailable.":null,requiredCapability:"projectContext" as const,links:{connect:connectResourcePath(intent)},revalidatedAt:new Date().toISOString()};
    if(!await this.projection.fileBelongsToProject(fileId,project.id,project.workspaceId))throw new NotFoundError("Deep link resource");
    const file=await this.cloud.file(session.userId,fileId),version=versionId?await this.cloud.version(session.userId,file.id,versionId):null;
    if(versionId&&!version)throw new NotFoundError("Deep link resource");
    const historical=Boolean(version&&!version.isCurrent),mode=historical?"HISTORICAL_READ_ONLY" as const:"CURRENT_FILE" as const;
    return{intent,mode,project:this.project(project),file:{id:file.id,name:file.displayName,currentVersionId:file.currentVersionId,currentRevisionId:file.currentRevisionId,currentVersionNumber:file.contentVersionNumber},version:version?{id:version.id,versionNumber:version.versionNumber,revisionId:version.revisionId,isCurrent:version.isCurrent}:null,resourceKind,readOnly:historical||project.status==="archived",banner:historical?`Visualizando versão histórica V${version?.versionNumber}.`:project.status==="archived"?"Project archived — remote changes are unavailable.":null,requiredCapability:resourceKind==="project"?"cloudSync" as const:"technicalContext" as const,minimumClientVersion:CAD_MINIMUM_CLIENT_VERSION,links:{connect:connectResourcePath(intent)},revalidatedAt:new Date().toISOString()};
  }
  private reference(intent:NexactCadDeepLinkIntent):Promise<CadDeepLinkTechnicalReference|null>{if(intent.action==="open-technical-item")return this.projection.technicalItem(intent.technicalItemId!);if(intent.action==="open-review")return this.projection.review(intent.reviewId!);return this.projection.decision(intent.decisionId!);}
  private project(project:NonNullable<Awaited<ReturnType<ProjectRepository["findById"]>>>){return{id:project.id,workspaceId:project.workspaceId,name:project.name,status:project.status,remoteWritesAllowed:project.status!=="archived"&&project.capabilities.edit};}
}

