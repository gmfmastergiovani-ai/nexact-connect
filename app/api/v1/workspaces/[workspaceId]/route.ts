import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { workspaceContainer } from "@/app/modules/workspaces/api/container";
import { updateWorkspacePayload } from "@/app/modules/workspaces/api/workspace-payload";

export const dynamic = "force-dynamic";
function id(request:Request){return new URL(request.url).pathname.split("/").pop()!;}

export const GET=withApiHandler(async(request)=>{const session=await requireSession(request);const {service}=await workspaceContainer();return ok({workspace:await service.get(id(request),session.userId)},request);});
export const PATCH=withApiHandler(async(request)=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"workspaces.update",session.userId,60,3_600);const {service}=await workspaceContainer();return ok({workspace:await service.update(id(request),session.userId,updateWorkspacePayload(await request.json()),createRequestContext(request).correlationId)},request);});
export const DELETE=withApiHandler(async(request)=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"workspaces.archive",session.userId,10,3_600);const {service}=await workspaceContainer();return ok({workspace:await service.archive(id(request),session.userId,createRequestContext(request).correlationId)},request);});

