import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
export const dynamic="force-dynamic";
export const POST=withApiHandler(async request=>{const {db,cloudService,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.cloud.associate",session.userId,20,60);const form=await request.formData(),keys=[...form.keys()];if(keys.some(key=>!["file","localFileIdentity"].includes(key)))throw new ValidationError("CAD association contains unsupported fields");const file=form.get("file"),localFileIdentity=String(form.get("localFileIdentity")??""),idempotencyKey=request.headers.get("idempotency-key")??"";if(!(file instanceof File))throw new ValidationError("file is required");return ok(await cloudService.associate(session,{file,localFileIdentity,idempotencyKey},request.headers.get("x-correlation-id")!),request,{status:201});});
