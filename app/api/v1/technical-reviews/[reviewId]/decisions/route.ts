import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic = "force-dynamic";
const id = (r: Request) => {
  const p = new URL(r.url).pathname.split("/");
  return p[p.indexOf("technical-reviews") + 1];
};
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok(
    {
      decisions: await (
        await technicalContextContainer()
      ).decisions.list(id(request), session.userId),
    },
    request,
  );
});
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(
    await getRuntimeDatabase(),
    "technical.decisions.issue",
    session.userId,
    30,
    3600,
  );
  const decision = await (
    await technicalContextContainer()
  ).decisions.create(
    id(request),
    session.userId,
    await request.json(),
    createRequestContext(request).correlationId,
    request.headers.get("idempotency-key"),
  );
  return ok({ decision }, request, { status: 201 });
});
