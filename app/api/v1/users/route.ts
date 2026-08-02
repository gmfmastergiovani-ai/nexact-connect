import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";

export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const query = new URL(request.url).searchParams.get("query") ?? "";
  return ok({ users: await (await conversationContainer()).searchUsers(session.userId, query) }, request);
});
