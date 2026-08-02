import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request); const url = new URL(request.url);
  return ok({ results: await (await conversationContainer()).search(session.userId, url.searchParams.get("q") ?? "", {
    conversationId: url.searchParams.get("conversationId") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  }) }, request);
});
