import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
const body=async(request:Request)=>{const value=await request.json().catch(()=>({})) as Record<string,unknown>;if(!value||Array.isArray(value)||Object.keys(value).some(key=>!["bindingId","status"].includes(key)))throw new ValidationError("Presence payload contains unsupported fields");return value;};
export const GET=withApiHandler(async request=>{const {db,session,collaborationService}=await requireCadSession(request);await enforceRateLimit(db,"cad.presence.read",session.userId,60,60);const bindingId=new URL(request.url).searchParams.get("bindingId")??undefined;return ok(await collaborationService.collaborators(session,bindingId),request);});
export const PUT=withApiHandler(async request=>{const {db,session,collaborationService}=await requireCadSession(request);await enforceRateLimit(db,"cad.presence.heartbeat",`${session.userId}:${session.cad.applicationInstanceId}`,12,60);return ok({presence:await collaborationService.heartbeat(session,await body(request))},request);});
export const DELETE=withApiHandler(async request=>{const {db,session,collaborationService}=await requireCadSession(request);await enforceRateLimit(db,"cad.presence.end",`${session.userId}:${session.cad.applicationInstanceId}`,30,60);return ok(await collaborationService.end(session),request);});
