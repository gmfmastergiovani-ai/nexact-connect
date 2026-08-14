import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
import { log } from "@/app/core/observability/logger";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const db = await getRuntimeDatabase();
  await enforceRateLimit(db, "technical-center.read", session.userId, 90, 60);
  const result = await (await technicalContextContainer()).center.get(
    session.userId,
    new URL(request.url),
  );
  log("info", "technical_center.aggregated", {
    scope: result.scope.type,
    resultCount: result.items.length,
    partial: result.partial,
    durationMs: result.performance.totalMs,
    authorizationMs: result.performance.authorizationMs,
    aggregationMs: result.performance.aggregationMs,
  });
  return ok(result, request);
});
