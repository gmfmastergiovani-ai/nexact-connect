import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";

export const GET=withApiHandler(async(request)=>{
  const {db,session}=await requireCadSession(request);
  await enforceRateLimit(db,"cad.connectivity",session.userId,30,60);
  return ok({healthy:true,authenticated:true,state:"CONNECTED",sessionExpiresAt:session.cad.expiresAt,serverTime:new Date().toISOString(),recommendedCheckAfterSeconds:30},request);
});
