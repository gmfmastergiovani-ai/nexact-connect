import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-1)!;
export const DELETE = withApiHandler(async request => {
  const session = await requireSession(request);
  await limitCloudAccess(session.userId, true);
  return ok(await (await cloudContainer()).revokeShare(session.userId, id(request), request.headers.get("x-correlation-id")!), request);
});
export const PATCH = withApiHandler(async request => {
  const session = await requireSession(request), input = await request.json() as Parameters<Awaited<ReturnType<typeof cloudContainer>>["updateGrant"]>[2];
  await limitCloudAccess(session.userId, true);
  return ok({ share: await (await cloudContainer()).updateGrant(session.userId, id(request), input, request.headers.get("x-correlation-id")!) }, request);
});
