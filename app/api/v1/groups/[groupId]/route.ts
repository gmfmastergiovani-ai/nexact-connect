import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { groupContainer } from "@/app/modules/groups/api/container";
import type { CreateGroupInput } from "@/app/modules/groups/domain/group";
import { requireSession } from "@/app/modules/identity/api/require-session";

const groupId = (request: Request) => new URL(request.url).pathname.split("/").at(-1)!;
export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok({ group: await (await groupContainer()).get(groupId(request), session.userId) }, request);
});
export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const input = await request.json() as Partial<CreateGroupInput>;
  return ok({ group: await (await groupContainer()).update(groupId(request), session.userId, input, request.headers.get("x-correlation-id")!) }, request);
});
export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok(await (await groupContainer()).remove(groupId(request), session.userId, request.headers.get("x-correlation-id")!), request);
});
