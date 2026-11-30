import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
export const POST=withApiHandler(async request=>{const {db,session,cloudService}=await requireCadSession(request);await enforceRateLimit(db,"cad.cloud.import",session.userId,20,60);const body=await request.json().catch(()=>null) as Record<string,unknown>|null;if(!body||Object.keys(body).some(key=>!["localFileIdentity","cloudFileId"].includes(key)))throw new ValidationError("Only localFileIdentity and cloudFileId may be supplied");return ok(await cloudService.importExisting(session,{localFileIdentity:String(body.localFileIdentity??""),cloudFileId:String(body.cloudFileId??""),idempotencyKey:request.headers.get("idempotency-key")??""},request.headers.get("x-correlation-id")??createRequestContext(request).correlationId),request,{status:201});});
