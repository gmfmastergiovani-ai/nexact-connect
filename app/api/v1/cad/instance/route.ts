import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";

export const DELETE=withApiHandler(async(request)=>{
  const {db,repository,session}=await requireCadSession(request);
  await enforceRateLimit(db,"cad.instance.revoke",session.userId,5,3_600);
  const correlationId=request.headers.get("x-correlation-id")??createRequestContext(request).correlationId;
  await repository.revokeInstance(session.authSessionId,session.userId,correlationId);
  return ok({revoked:true},request);
});
