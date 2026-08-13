import { ValidationError } from "@/app/core/http/errors";
import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { workspaceContainer } from "@/app/modules/workspaces/api/container";

export const dynamic = "force-dynamic";

export const PUT = withApiHandler(async (request) => {
  const session = await requireSession(request); const body = await request.json() as {workspaceId?:unknown};
  if (typeof body.workspaceId !== "string" || !body.workspaceId) throw new ValidationError("workspaceId is required");
  const { service } = await workspaceContainer();
  const workspace = await service.select(body.workspaceId,session.userId,createRequestContext(request).correlationId);
  return ok({workspace},request);
});

