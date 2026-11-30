import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";
const bindingId=(request:Request)=>new URL(request.url).pathname.split("/").at(-2)!;
export const GET=withApiHandler(async request=>{const {db,cloudService,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.cloud.history",`${session.userId}:${session.cad.applicationInstanceId}`,60,60);const url=new URL(request.url);return ok(await cloudService.history(session,bindingId(request),{limit:Number(url.searchParams.get("limit")??25),cursor:url.searchParams.get("cursor")}),request);});
