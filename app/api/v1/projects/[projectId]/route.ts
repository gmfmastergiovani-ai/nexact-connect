import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { projectContainer } from "@/app/modules/projects/api/container";
import { updateProjectPayload } from "@/app/modules/projects/api/project-payload";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request: Request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "projects.update", session.userId, 120, 3_600);
  const projectId = new URL(request.url).pathname.split("/").pop()!;
  const { service } = await projectContainer();
  return ok({ project: await service.get(projectId, session.userId) }, request);
});

export const PATCH = withApiHandler(async (request: Request) => {
  const session = await requireSession(request);
  const projectId = new URL(request.url).pathname.split("/").pop()!;
  const patch = updateProjectPayload(await request.json());
  const { service } = await projectContainer();
  const project = await service.update(projectId, session.userId, patch, createRequestContext(request).correlationId);
  return ok({ project }, request);
});

export const DELETE = withApiHandler(async (request: Request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "projects.archive", session.userId, 30, 3_600);
  const projectId = new URL(request.url).pathname.split("/").pop()!;
  const { service } = await projectContainer();
  const project = await service.archive(projectId, session.userId, createRequestContext(request).correlationId);
  return ok({ project }, request);
});
