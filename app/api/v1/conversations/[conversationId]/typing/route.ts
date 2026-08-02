import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
export const dynamic = "force-dynamic";
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request); const parts = new URL(request.url).pathname.split("/");
  const input = await request.json() as { active: boolean };
  await (await conversationContainer()).setTyping(parts.at(-2)!, session.userId, input.active);
  return ok({ active: input.active }, request);
});
