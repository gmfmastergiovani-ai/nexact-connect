import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { ValidationError } from "@/app/core/http/errors";
export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request); const url = new URL(request.url); const query = url.searchParams.get("q") ?? "";
  if (query.length > 120) throw new ValidationError("A consulta deve possuir até 120 caracteres");
  await enforceRateLimit(await getRuntimeDatabase(), "messages.search", session.userId, 90, 60);
  return ok({ results: await (await conversationContainer()).search(session.userId, query, {
    conversationId: url.searchParams.get("conversationId") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  }) }, request);
});
