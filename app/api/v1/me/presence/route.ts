import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { userSettingsContainer } from "@/app/modules/users/api/container";
import type { PresenceInput } from "@/app/modules/users/domain/user-settings";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const { service } = await userSettingsContainer();
  return ok({ presence: await service.presence(session.userId) }, request);
});

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const input = (await request.json()) as PresenceInput;
  const { service } = await userSettingsContainer();
  return ok({ presence: await service.updatePresence(session.userId, input, createRequestContext(request).correlationId) }, request);
});

