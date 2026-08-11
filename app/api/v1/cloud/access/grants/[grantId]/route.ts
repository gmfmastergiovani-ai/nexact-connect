import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import type { GrantMutationInput } from "@/app/modules/cloud/application/authorization-ports";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-1)!;
export const PATCH = withApiHandler(async request => {
  const session = await requireSession(request), input = await request.json() as Partial<Pick<GrantMutationInput, "role" | "effect" | "inherit" | "expiresAt">>;
  await limitCloudAccess(session.userId, true);
  return ok({ grant: await (await cloudContainer()).updateGrant(session.userId, id(request), input, request.headers.get("x-correlation-id")!) }, request);
});
export const DELETE = withApiHandler(async request => {
  const session = await requireSession(request);
  await limitCloudAccess(session.userId, true);
  return ok(await (await cloudContainer()).revokeGrant(session.userId, id(request), request.headers.get("x-correlation-id")!), request);
});
