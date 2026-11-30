import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
export const POST=withApiHandler(async request=>{const {db,session,deepLinkService}=await requireCadSession(request);await enforceRateLimit(db,"cad.deep-link.resolve",`${session.userId}:${session.cad.applicationInstanceId}`,30,60);const body=await request.json().catch(()=>null) as Record<string,unknown>|null;if(!body||Object.keys(body).length!==1||typeof body.uri!=="string")throw new ValidationError("Only uri may be supplied");return ok({resolution:await deepLinkService.resolve(session,body.uri)},request);});
