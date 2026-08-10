import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { fileContainer } from "@/app/modules/files/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id = (request: Request) => new URL(request.url).pathname.split("/").at(-1)!;
export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok({ file: await (await fileContainer()).metadata(id(request),session.userId) }, request);
});
export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok(await (await fileContainer()).remove(id(request),session.userId,request.headers.get("x-correlation-id")!), request);
});
