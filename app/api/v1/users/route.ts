import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { conversationContainer } from "@/app/modules/conversations/api/container";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { ValidationError } from "@/app/core/http/errors";

export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const query = new URL(request.url).searchParams.get("query") ?? "";
  if (query.length > 120) throw new ValidationError("A consulta deve possuir até 120 caracteres");
  await enforceRateLimit(await getRuntimeDatabase(), "users.search", session.userId, 120, 60);
  return ok({ users: await (await conversationContainer()).searchUsers(session.userId, query) }, request);
});
