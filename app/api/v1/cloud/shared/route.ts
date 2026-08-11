import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const GET = withApiHandler(async request => {
  const session = await requireSession(request), direction = new URL(request.url).searchParams.get("direction") === "by_me" ? "by_me" : "with_me";
  await limitCloudAccess(session.userId, false);
  return ok({ items: await (await cloudContainer()).shared(session.userId, direction) }, request);
});
