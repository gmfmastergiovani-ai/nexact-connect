import { AppError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { CloudService } from "@/app/modules/cloud/application/cloud-service";
import type { ProjectRepository } from "@/app/modules/projects/application/ports";
import type { CadCloudBindingRepository } from "./cad-cloud-ports";
import type { CadAuthenticatedSession, CadIntegrationRepository } from "./ports";
import type { CadCollaborationRepository } from "./cad-collaboration-ports";
import { CAD_CLIENT_EVENT_TYPES, CAD_HEARTBEAT_INTERVAL_SECONDS, CAD_PRESENCE_TTL_SECONDS, classifyCadEvent, type CadClientEventType } from "../domain/cad-collaboration";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVENT_TYPES=new Set<string>(CAD_CLIENT_EVENT_TYPES);
const METADATA_KEYS=new Set(["syncDirection","conflictKind","transport","clientOccurredAt"]);
const text=(value:unknown,max:number)=>typeof value==="string"?value.normalize("NFKC").trim().slice(0,max):null;

export class CadCollaborationService {
  constructor(private readonly repository:CadCollaborationRepository,private readonly cad:CadIntegrationRepository,private readonly bindings:CadCloudBindingRepository,private readonly projects:ProjectRepository,private readonly cloud:CloudService){}

  async heartbeat(session:CadAuthenticatedSession,input:{bindingId?:unknown;status?:unknown}){
    if(input.status!==undefined&&input.status!=="ACTIVE_IN_PROJECT")throw new ValidationError("Only ACTIVE_IN_PROJECT presence may be published here");
    const context=await this.resolveContext(session,input.bindingId);
    const presence=await this.repository.heartbeat({cadSessionId:session.cad.id,authSessionId:session.authSessionId,userId:session.userId,applicationInstanceId:session.cad.applicationInstanceId,applicationVersion:session.cad.applicationVersion,workspaceId:context.workspaceId,projectId:context.projectId,fileId:context.fileId});
    return{status:"ACTIVE_IN_PROJECT" as const,applicationId:session.cad.applicationId,projectId:context.projectId,fileId:context.fileId,...presence,ttlSeconds:CAD_PRESENCE_TTL_SECONDS,recommendedHeartbeatSeconds:CAD_HEARTBEAT_INTERVAL_SECONDS,visibility:"authorized-project-participants" as const,transparency:"Your presence in this Project is visible to authorized collaborators."};
  }

  async end(session:CadAuthenticatedSession){await this.repository.endPresence(session.authSessionId,session.userId);return{ended:true};}

  async collaborators(session:CadAuthenticatedSession,bindingId?:unknown){
    const context=await this.resolveContext(session,bindingId);
    return this.filterAuthorized(await this.repository.listPresence(context.projectId,context.fileId),context.projectId,session.userId);
  }

  async projectCollaborators(userId:string,projectId:string,fileId?:string|null){
    if(!UUID.test(projectId))throw new NotFoundError("Project presence");
    const project=await this.projects.findById(projectId,userId);if(!project)throw new NotFoundError("Project presence");
    if(fileId){if(!UUID.test(fileId)||!await this.repository.fileBelongsToProject(fileId,project.id,project.workspaceId))throw new NotFoundError("Project presence");await this.cloud.file(userId,fileId);}
    return this.filterAuthorized(await this.repository.listPresence(project.id,fileId??null),project.id,userId);
  }

  async event(session:CadAuthenticatedSession,raw:unknown,idempotencyKey:string){
    if(!idempotencyKey.trim()||idempotencyKey.length>128)throw new ValidationError("Idempotency-Key must contain 1 to 128 characters");
    if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new ValidationError("CAD event payload is required");
    const input=raw as Record<string,unknown>,allowed=new Set(["eventType","bindingId","metadata"]);
    if(Object.keys(input).some(key=>!allowed.has(key)))throw new ValidationError("CAD event contains server-controlled or unsupported fields");
    const eventType=String(input.eventType??"");
    if(!EVENT_TYPES.has(eventType))throw new ValidationError("CAD event type is not registered for client ingestion");
    const typedEvent=eventType as CadClientEventType,requiresFile=typedEvent!=="cad.project.opened";
    if(requiresFile&&!input.bindingId)throw new ValidationError("This CAD event requires the current DNX binding");
    const context=await this.resolveContext(session,input.bindingId);
    const metadata=this.metadata(input.metadata),clientOccurredAt=typeof metadata.clientOccurredAt==="string"?metadata.clientOccurredAt:null;
    if(clientOccurredAt){const parsed=Date.parse(clientOccurredAt);if(!Number.isFinite(parsed)||Math.abs(Date.now()-parsed)>86_400_000)throw new ValidationError("clientOccurredAt is outside the accepted operational window");}
    const canonical=JSON.stringify({eventType:typedEvent,projectId:context.projectId,fileId:context.fileId,metadata});
    const requestFingerprint=await digest(canonical);
    return this.repository.recordEvent({cadSessionId:session.cad.id,userId:session.userId,workspaceId:context.workspaceId,projectId:context.projectId,fileId:context.fileId,eventType:typedEvent,classification:classifyCadEvent(typedEvent),idempotencyKey,requestFingerprint,metadata,clientOccurredAt});
  }

  private async resolveContext(session:CadAuthenticatedSession,bindingId?:unknown){
    const selected=await this.cad.getProjectContext(session.authSessionId);if(!selected)throw new AppError("CAD_PROJECT_CONTEXT_REQUIRED","Select a Project before publishing collaboration signals",409);
    const project=await this.projects.findById(selected.projectId,session.userId);if(!project)throw new NotFoundError("CAD collaboration context");
    if(bindingId===undefined||bindingId===null||bindingId==="")return{workspaceId:project.workspaceId,projectId:project.id,fileId:null};
    const id=String(bindingId);if(!UUID.test(id))throw new NotFoundError("CAD collaboration context");
    const binding=await this.bindings.find(session.userId,session.cad.applicationInstanceId,id);if(!binding||binding.projectId!==project.id||binding.workspaceId!==project.workspaceId)throw new NotFoundError("CAD collaboration context");
    await this.cloud.file(session.userId,binding.cloudFileId);
    return{workspaceId:project.workspaceId,projectId:project.id,fileId:binding.cloudFileId};
  }

  private async filterAuthorized(rows:Awaited<ReturnType<CadCollaborationRepository["listPresence"]>>,projectId:string,currentUserId:string){
    const authorized=(await Promise.all(rows.map(async row=>await this.projects.findById(projectId,row.userId)?row:null))).filter((row):row is NonNullable<typeof row>=>Boolean(row));
    return{collaborators:authorized.map(row=>({...row,isCurrentUser:row.userId===currentUserId})),count:authorized.length,expiresAutomatically:true,productivityInference:false};
  }

  private metadata(raw:unknown){if(raw===undefined)return{};if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new ValidationError("Event metadata must be an object");const input=raw as Record<string,unknown>;if(Object.keys(input).some(key=>!METADATA_KEYS.has(key)))throw new ValidationError("Event metadata contains unsupported fields");const result:Record<string,string|number|boolean|null>={};for(const [key,value] of Object.entries(input)){if(value!==null&&!['string','number','boolean'].includes(typeof value))throw new ValidationError("Event metadata value is invalid");if(typeof value==="string"){const normalized=text(value,120);if(normalized)result[key]=normalized;}else result[key]=value as number|boolean|null;}if(JSON.stringify(result).length>1024)throw new ValidationError("Event metadata is too large");return result;}
}
async function digest(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");}

