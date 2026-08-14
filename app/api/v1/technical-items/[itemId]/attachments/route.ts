import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic="force-dynamic";
const id=(request:Request)=>{const parts=new URL(request.url).pathname.split("/");return parts[parts.indexOf("technical-items")+1];};
export const POST=withApiHandler(async request=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"technical.attachments.create",session.userId,40,3600);const attachment=await(await technicalContextContainer()).service.addItemAttachment(id(request),session.userId,await request.json(),createRequestContext(request).correlationId);return ok({attachment},request,{status:201});});
