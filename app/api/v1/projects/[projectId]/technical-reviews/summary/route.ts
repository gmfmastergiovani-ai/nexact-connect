import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic = "force-dynamic";
const id = (r: Request) => {
  const p = new URL(r.url).pathname.split("/");
  return p[p.indexOf("projects") + 1];
};
export const GET = withApiHandler(async (request) => {
  const s = await requireSession(request);
  return ok(
    {
      summary: await (
        await technicalContextContainer()
      ).reviews.summary(id(request), s.userId),
    },
    request,
  );
});
