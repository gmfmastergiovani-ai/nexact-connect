import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { projectContainer } from "@/app/modules/projects/api/container";
import { createProjectPayload } from "@/app/modules/projects/api/project-payload";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export const dynamic = "force-dynamic";

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "projects.create", session.userId, 20, 3_600);
  const input = createProjectPayload(await request.json());
  const { service } = await projectContainer();
  const project = await service.create(session.userId, input, createRequestContext(request).correlationId);
  return ok({ project }, request, { status: 201 });
});

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "20");
  const cursor = url.searchParams.get("cursor") ?? undefined;
  let workspaceId = url.searchParams.get("workspaceId") ?? "";
  if (!workspaceId) {
    const db = await getRuntimeDatabase();
    const active = await db.prepare("SELECT active_workspace_id workspaceId FROM workspace_preferences WHERE user_id=?").bind(session.userId).first<{workspaceId:string}>();
    workspaceId = active?.workspaceId ?? "";
  }
  const { service } = await projectContainer();
  const result = await service.list(session.userId, {
    workspaceId, limit, cursor, search: url.searchParams.get("q") ?? undefined,
    status: (url.searchParams.get("status") ?? "all") as never,
    discipline: (url.searchParams.get("discipline") ?? undefined) as never,
    responsibleUserId: url.searchParams.get("responsibleUserId") ?? undefined,
    type: (url.searchParams.get("type") ?? undefined) as never,
    sort: (url.searchParams.get("sort") ?? "updated") as never,
    direction: (url.searchParams.get("direction") ?? "desc") as "asc"|"desc",
  });
  return ok(result, request);
});
