import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { projectContainer } from "@/app/modules/projects/api/container";
import type { CreateProjectInput } from "@/app/modules/projects/domain/project";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export const dynamic = "force-dynamic";

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "projects.create", session.userId, 20, 3_600);
  const input = (await request.json()) as CreateProjectInput;
  const { service } = await projectContainer();
  const project = await service.create(session.userId, input, createRequestContext(request).correlationId);
  return ok({ project }, request, { status: 201 });
});

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "20");
  const cursor = url.searchParams.get("cursor") ?? undefined;
  const { service } = await projectContainer();
  const result = await service.list(session.userId, limit, cursor);
  return ok(result, request);
});
