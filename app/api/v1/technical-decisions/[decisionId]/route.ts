import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic = "force-dynamic";
const id = (r: Request) => {
  const p = new URL(r.url).pathname.split("/");
  return p[p.indexOf("technical-decisions") + 1];
};
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok(
    {
      decision: await (
        await technicalContextContainer()
      ).decisions.get(id(request), session.userId),
    },
    request,
  );
});
