import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { createCommunityPayload } from "@/app/modules/communities/api/community-payload";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.create", session.userId, 8, 3_600);
  const input = createCommunityPayload(await request.json());
  const { service } = await communityContainer();
  const community = await service.create(session.userId, input, createRequestContext(request).correlationId);
  return ok({ community }, request, { status: 201 });
});

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.list", session.userId, 120, 60);
  const url = new URL(request.url);
  const scope = (url.searchParams.get("scope") ?? "accessible") as "mine" | "accessible";
  const limit = Number(url.searchParams.get("limit") ?? "24");
  const cursor = url.searchParams.get("cursor") ?? undefined;
  const { service } = await communityContainer();
  return ok(await service.list(session.userId, scope, limit, cursor), request);
});

