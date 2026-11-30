import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";
export const GET=withApiHandler(async(request)=>{const {db,service,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.capabilities",`${session.userId}:${session.cad.applicationInstanceId}`,60,60);return ok({...service.capabilities(session.cad.applicationVersion),negotiatedCapabilities:session.cad.negotiatedCapabilities,serverTime:new Date().toISOString()},request);});
