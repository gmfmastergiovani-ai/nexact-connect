import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudIntegrity } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const POST = withApiHandler(async request => {
  const session = await requireSession(request);
  await limitCloudIntegrity(session.userId);
  return ok(await (await cloudContainer()).reconcile(session.userId, request.headers.get("x-correlation-id")!), request);
});
