import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { groupContainer } from "@/app/modules/groups/api/container";
import type { CreateGroupInput } from "@/app/modules/groups/domain/group";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok({ groups: await (await groupContainer()).list(session.userId) }, request);
});
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "groups.create", session.userId, 10, 3_600);
  const input = await request.json() as CreateGroupInput;
  const group = await (await groupContainer()).create(session.userId, input, request.headers.get("x-correlation-id")!);
  return ok({ group }, request, { status: 201 });
});
