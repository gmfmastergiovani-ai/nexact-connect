import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import type { GrantMutationInput } from "@/app/modules/cloud/application/authorization-ports";
import type { CloudResourceType } from "@/app/modules/cloud/domain/authorization";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const GET = withApiHandler(async request => {
  const session = await requireSession(request), url = new URL(request.url);
  await limitCloudAccess(session.userId, false);
  return ok(await (await cloudContainer()).access(session.userId, url.searchParams.get("resourceType") as CloudResourceType, url.searchParams.get("resourceId") ?? ""), request);
});

export const POST = withApiHandler(async request => {
  const session = await requireSession(request), input = await request.json() as GrantMutationInput;
  await limitCloudAccess(session.userId, true);
  return ok({ grant: await (await cloudContainer()).grant(session.userId, input, request.headers.get("x-correlation-id")!) }, request, { status: 201 });
});
