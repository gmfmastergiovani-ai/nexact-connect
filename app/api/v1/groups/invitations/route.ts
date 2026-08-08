import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { groupContainer } from "@/app/modules/groups/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";
export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  return ok({ invitations: await (await groupContainer()).invitations(session.userId) }, request);
});
