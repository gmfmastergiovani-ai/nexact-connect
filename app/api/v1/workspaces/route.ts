import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { workspaceContainer } from "@/app/modules/workspaces/api/container";
import { createWorkspacePayload } from "@/app/modules/workspaces/api/workspace-payload";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request); const url = new URL(request.url);
  const { service } = await workspaceContainer();
  const result = await service.list(session.userId,Number(url.searchParams.get("limit") ?? "30"),url.searchParams.get("cursor") ?? undefined,createRequestContext(request).correlationId);
  return ok(result,request);
});

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(),"workspaces.create",session.userId,10,3_600);
  const { service } = await workspaceContainer();
  const workspace = await service.create(session.userId,createWorkspacePayload(await request.json()),createRequestContext(request).correlationId);
  return ok({workspace},request,{status:201});
});

