import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { ProjectService } from "@/app/modules/projects/application/project-service";
import { D1ProjectRepository } from "@/app/modules/projects/infrastructure/d1-project-repository";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";
export const GET=withApiHandler(async(request)=>{const {db,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.project.discovery",session.userId,60,60);const url=new URL(request.url),workspaceId=url.searchParams.get("workspaceId");if(!workspaceId)throw new ValidationError("workspaceId is required");if([...url.searchParams.keys()].some(key=>key!=="workspaceId"))throw new ValidationError("Unsupported query parameter");const result=await new ProjectService(new D1ProjectRepository(db)).list(session.userId,{workspaceId,status:"all",sort:"updated",direction:"desc",limit:50});return ok({projects:result.items.map(project=>({id:project.id,workspaceId:project.workspaceId,name:project.name,code:project.code,status:project.status,cloudRootFolderId:project.cloudRootFolderId,capabilities:{view:project.capabilities.view,edit:project.capabilities.edit,manage:project.capabilities.manage},remoteWritesAllowed:project.status!=="archived"&&project.capabilities.edit})),nextCursor:result.nextCursor},request);});
