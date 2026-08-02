import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";

export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok({ conversations: await (await conversationContainer()).list(session.userId) }, request);
});
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const input = await request.json() as { participantUserId: string };
  const conversationId = await (await conversationContainer()).createDirect(session.userId, input.participantUserId);
  return ok({ conversationId }, request, { status: 201 });
});
