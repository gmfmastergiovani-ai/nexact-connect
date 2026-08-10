import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { groupContainer } from "@/app/modules/groups/api/container";
import type { GroupRole } from "@/app/modules/groups/domain/group";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-2)!;
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "groups.invite", session.userId, 30, 3_600);
  const input = await request.json() as { inviteeUserId: string; role?: GroupRole };
  const invitation = await (await groupContainer()).invite(id(request), session.userId, input.inviteeUserId, input.role ?? "member", request.headers.get("x-correlation-id")!);
  return ok({ invitation }, request, { status: 201 });
});
