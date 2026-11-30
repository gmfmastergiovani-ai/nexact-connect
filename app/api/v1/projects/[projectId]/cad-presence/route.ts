import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { cadIntegrationContainer } from "@/app/modules/cad-integration/api/container";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async(request:Request)=>{const session=await requireSession(request),url=new URL(request.url),parts=url.pathname.split("/"),projectId=parts[parts.indexOf("projects")+1]??"",container=await cadIntegrationContainer();await enforceRateLimit(container.db,"project.cad-presence.read",`${session.userId}:${projectId}`,60,60);const fileId=url.searchParams.get("fileId");return ok(await container.collaborationService.projectCollaborators(session.userId,projectId,fileId),request);});
