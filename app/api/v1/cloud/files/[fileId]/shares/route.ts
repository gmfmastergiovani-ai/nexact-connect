import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-2)!;
export const GET = withApiHandler(async request => {
  const session = await requireSession(request);
  await limitCloudAccess(session.userId, false);
  return ok({ shares: await (await cloudContainer()).shares(session.userId, id(request)) }, request);
});
export const POST = withApiHandler(async request => {
  const session = await requireSession(request), input = await request.json() as { granteeUserId:string; permission:"view"|"download"|"edit"|"manage"; expiresAt?:string|null };
  await limitCloudAccess(session.userId, true);
  return ok({ share: await (await cloudContainer()).share(session.userId, id(request), input, request.headers.get("x-correlation-id")!) }, request, { status:201 });
});
