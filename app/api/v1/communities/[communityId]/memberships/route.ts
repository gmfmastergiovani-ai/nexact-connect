import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";
const communityId = (request: Request) => decodeURIComponent(new URL(request.url).pathname.split("/").at(-2) ?? "");

export const GET = withApiHandler(async request => {
  const session = await requireSession(request), url = new URL(request.url);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.members.list", session.userId, 120, 60);
  const { memberships } = await communityContainer();
  return ok(await memberships.list(communityId(request), session.userId, { status: url.searchParams.get("status") ?? undefined, role: url.searchParams.get("role") ?? undefined, query: url.searchParams.get("q") ?? undefined, limit: Number(url.searchParams.get("limit") ?? "24"), cursor: url.searchParams.get("cursor") ?? undefined }), request);
});

export const POST = withApiHandler(async request => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.join", session.userId, 12, 3_600);
  const { memberships } = await communityContainer();
  return ok({ membership: await memberships.join(communityId(request), session.userId, createRequestContext(request).correlationId) }, request, { status: 201 });
});

export const DELETE = withApiHandler(async request => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.leave", session.userId, 12, 3_600);
  const { memberships } = await communityContainer();
  return ok({ membership: await memberships.leave(communityId(request), session.userId, createRequestContext(request).correlationId) }, request);
});
