import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";
const correlation=(request:Request)=>request.headers.get("x-correlation-id")??createRequestContext(request).correlationId;
export const GET=withApiHandler(async(request)=>{const {db,service,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.project.context.read",`${session.userId}:${session.cad.applicationInstanceId}`,120,60);return ok({context:await service.projectContext(session)},request);});
export const PUT=withApiHandler(async(request)=>{const {db,service,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.project.select",session.userId,60,60);const body=await request.json().catch(()=>null) as Record<string,unknown>|null;if(!body||Object.keys(body).some(key=>key!=="projectId"))throw new ValidationError("Only projectId may be supplied");const projectId=String(body.projectId??"");return ok({context:await service.selectProject(session,projectId,correlation(request))},request);});
export const DELETE=withApiHandler(async(request)=>{const {db,repository,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.project.context.clear",`${session.userId}:${session.cad.applicationInstanceId}`,30,60);await repository.clearProjectContext(session.authSessionId,session.userId,correlation(request));return ok({cleared:true},request);});
