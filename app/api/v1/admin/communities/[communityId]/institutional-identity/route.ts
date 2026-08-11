import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const database = await getRuntimeDatabase();
  await enforceRateLimit(database, "communities.institutional-identity.change", session.userId, 8, 3_600);
  const communityId = decodeURIComponent(new URL(request.url).pathname.split("/").at(-2) ?? "");
  const identity = await (await communityContainer()).trust.updateIdentity(communityId, session.userId, await request.json() as Record<string, unknown>, createRequestContext(request).correlationId);
  return ok({ identity }, request);
});
