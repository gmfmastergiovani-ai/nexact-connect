import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { userSettingsContainer } from "@/app/modules/users/api/container";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const { repository } = await userSettingsContainer();
  return ok({ sessions: await repository.listSessions(session.userId), currentSessionId: session.id }, request);
});

