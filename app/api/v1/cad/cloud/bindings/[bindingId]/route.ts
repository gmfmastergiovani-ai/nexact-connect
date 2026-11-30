import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
const bindingId=(request:Request)=>new URL(request.url).pathname.split("/").at(-1)!;
export const GET=withApiHandler(async request=>{const {db,cloudService,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.cloud.status",`${session.userId}:${session.cad.applicationInstanceId}`,120,60);const url=new URL(request.url),localChecksumSha256=url.searchParams.get("localChecksumSha256"),localChanged=url.searchParams.has("localChanged")?url.searchParams.get("localChanged")==="true":undefined;return ok(await cloudService.status(session,bindingId(request),{localChecksumSha256,localChanged},request.headers.get("x-correlation-id")!),request);});
