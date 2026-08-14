import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic = "force-dynamic";
const id = (r: Request) => {
  const p = new URL(r.url).pathname.split("/");
  return p[p.indexOf("technical-contexts") + 1];
};
export const GET = withApiHandler(async (request) => {
  const s = await requireSession(request),
    u = new URL(request.url);
  await enforceRateLimit(
    await getRuntimeDatabase(),
    "technical.reviews.list",
    s.userId,
    120,
    60,
  );
  return ok(
    await (
      await technicalContextContainer()
    ).reviews.list(id(request), s.userId, {
      status: u.searchParams.get("status") ?? undefined,
      reviewerId: u.searchParams.get("reviewerId") ?? undefined,
      overdue: u.searchParams.get("overdue") === "true" ? true : undefined,
      limit: Number(u.searchParams.get("limit") ?? 20),
      cursor: u.searchParams.get("cursor") ?? undefined,
    }),
    request,
  );
});
export const POST = withApiHandler(async (request) => {
  const s = await requireSession(request);
  await enforceRateLimit(
    await getRuntimeDatabase(),
    "technical.reviews.create",
    s.userId,
    30,
    3600,
  );
  const review = await (
    await technicalContextContainer()
  ).reviews.create(
    id(request),
    s.userId,
    await request.json(),
    createRequestContext(request).correlationId,
    request.headers.get("idempotency-key"),
  );
  return ok({ review }, request, { status: 201 });
});
