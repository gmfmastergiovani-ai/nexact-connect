import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { updateCommunityPayload } from "@/app/modules/communities/api/community-payload";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

function communityId(request: Request): string {
  return decodeURIComponent(new URL(request.url).pathname.split("/").pop() ?? "");
}

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.read", session.userId, 180, 60);
  const { service } = await communityContainer();
  return ok({ community: await service.getById(communityId(request), session.userId) }, request);
});

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.update", session.userId, 60, 3_600);
  const { service } = await communityContainer();
  const community = await service.update(communityId(request), session.userId, updateCommunityPayload(await request.json()), createRequestContext(request).correlationId);
  return ok({ community }, request);
});

export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.archive", session.userId, 10, 86_400);
  const { service } = await communityContainer();
  const community = await service.archive(communityId(request), session.userId, createRequestContext(request).correlationId);
  return ok({ community }, request);
});

