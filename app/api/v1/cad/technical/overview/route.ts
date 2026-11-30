import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const {db,technicalService,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.technical.read",session.userId,90,60);const bindingId=new URL(request.url).searchParams.get("bindingId");if(!bindingId)throw new ValidationError("bindingId is required");return ok(await technicalService.overview(session,bindingId),request);});
