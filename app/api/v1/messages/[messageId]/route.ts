import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
export const dynamic = "force-dynamic";
export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request); const messageId = new URL(request.url).pathname.split("/").pop()!;
  const input = await request.json() as { body: string };
  return ok({ message: await (await conversationContainer()).edit(messageId, session.userId, input.body) }, request);
});
export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request); const messageId = new URL(request.url).pathname.split("/").pop()!;
  return ok(await (await conversationContainer()).remove(messageId, session.userId), request);
});
