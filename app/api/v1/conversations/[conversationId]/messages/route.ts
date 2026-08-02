import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export const dynamic = "force-dynamic";
function id(request: Request) { return new URL(request.url).pathname.split("/").at(-2)!; }
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request); const url = new URL(request.url);
  const repository = await conversationContainer();
  const page = await repository.messages(id(request), session.userId, {
    after: url.searchParams.get("after") ?? undefined,
    before: url.searchParams.get("before") ?? undefined,
    limit: Number(url.searchParams.get("limit") ?? "50"),
  });
  const typing = await repository.typing(id(request), session.userId);
  return ok({ messages: page.items, nextCursor: page.nextCursor, typing }, request);
});
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "messages.send", session.userId, 60, 60);
  const input = await request.json() as { body: string; replyToMessageId?: string };
  const message = await (await conversationContainer()).send(id(request), session.userId, input.body, input.replyToMessageId, request.headers.get("x-correlation-id")!);
  return ok({ message }, request, { status: 201 });
});
