import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "communities.trust.history", session.userId, 60, 60);
  const communityId = decodeURIComponent(new URL(request.url).pathname.split("/").at(-2) ?? "");
  return ok(await (await communityContainer()).trust.history(communityId, session.userId), request);
});
