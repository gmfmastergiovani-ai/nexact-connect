import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
export const POST=withApiHandler(async request=>{const {db,session,collaborationService}=await requireCadSession(request);await enforceRateLimit(db,"cad.activity.ingest",`${session.userId}:${session.cad.applicationInstanceId}`,30,60);const idempotencyKey=request.headers.get("idempotency-key")??"";const payload=await request.json().catch(()=>null);return ok({event:await collaborationService.event(session,payload,idempotencyKey)},request,{status:202});});
