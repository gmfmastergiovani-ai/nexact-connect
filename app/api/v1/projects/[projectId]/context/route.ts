import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { projectIntegrationContainer } from "@/app/modules/projects/api/integration-container";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"projects.context",session.userId,120,60);const parts=new URL(request.url).pathname.split("/");const projectId=parts[parts.indexOf("projects")+1];return ok(await (await projectIntegrationContainer()).home(projectId,session.userId,createRequestContext(request).correlationId),request);});
