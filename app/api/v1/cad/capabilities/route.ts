import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";
export const GET=withApiHandler(async(request)=>{const {service,session}=await requireCadSession(request);return ok({...service.capabilities(session.cad.applicationVersion),negotiatedCapabilities:session.cad.negotiatedCapabilities,serverTime:new Date().toISOString()},request);});
