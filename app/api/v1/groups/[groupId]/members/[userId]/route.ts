import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { groupContainer } from "@/app/modules/groups/api/container";
import type { GroupRole } from "@/app/modules/groups/domain/group";
import { requireSession } from "@/app/modules/identity/api/require-session";

const ids = (request: Request) => { const parts = new URL(request.url).pathname.split("/"); return { groupId: parts.at(-3)!, userId: parts.at(-1)! }; };
export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request); const input = await request.json() as { role: GroupRole }; const value = ids(request);
  return ok({ member: await (await groupContainer()).changeRole(value.groupId, session.userId, value.userId, input.role, request.headers.get("x-correlation-id")!) }, request);
});
export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request); const value = ids(request);
  return ok(await (await groupContainer()).removeMember(value.groupId, session.userId, value.userId, request.headers.get("x-correlation-id")!), request);
});
