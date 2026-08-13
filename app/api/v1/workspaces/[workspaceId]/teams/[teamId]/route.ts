import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { accessContainer } from "@/app/modules/access/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

const ids = (request: Request) => {
  const parts = new URL(request.url).pathname.split("/");
  return { workspaceId: parts[4], teamId: parts[6] };
};

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "workspace.team.update", session.userId, 30, 3_600);
  const { workspaceId, teamId } = ids(request);
  return ok({ team: await (await accessContainer()).updateTeam(workspaceId, teamId, session.userId, await request.json(), createRequestContext(request).correlationId) }, request);
});

export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "workspace.team.archive", session.userId, 10, 3_600);
  const { workspaceId, teamId } = ids(request);
  return ok({ team: await (await accessContainer()).archiveTeam(workspaceId, teamId, session.userId, createRequestContext(request).correlationId) }, request);
});
