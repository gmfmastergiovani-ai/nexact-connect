import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.settings", session.userId, 90, 60);
  const parts = new URL(request.url).pathname.split("/");
  const id = decodeURIComponent(parts[parts.length - 2] ?? "");
  const { service, memberships } = await communityContainer();
  const community = await service.getById(id, session.userId);
  const access = await memberships.summary(id, session.userId);
  return ok({ community, capabilities: access.capabilities, membership: access.membership, counts: access.counts }, request);
});
