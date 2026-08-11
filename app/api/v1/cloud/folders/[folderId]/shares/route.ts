import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudAccess } from "@/app/modules/cloud/api/rate-limit";
import type { CloudAccessRole, CloudGrantEffect, CloudPrincipalType } from "@/app/modules/cloud/domain/authorization";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-2)!;
export const GET = withApiHandler(async request => {
  const session = await requireSession(request);
  await limitCloudAccess(session.userId, false);
  return ok(await (await cloudContainer()).access(session.userId, "folder", id(request)), request);
});
export const POST = withApiHandler(async request => {
  const session = await requireSession(request), input = await request.json() as { principalType:CloudPrincipalType; principalId:string; role:CloudAccessRole; effect?:CloudGrantEffect; inherit?:boolean; expiresAt?:string|null };
  await limitCloudAccess(session.userId, true);
  return ok({ grant: await (await cloudContainer()).grant(session.userId, { resourceType:"folder", resourceId:id(request), ...input }, request.headers.get("x-correlation-id")!) }, request, { status: 201 });
});
