import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { requireSession } from "@/app/modules/identity/application/require-session";
import { userSettingsContainer } from "@/app/modules/users/api/container";
import type { UserPreferencesInput } from "@/app/modules/users/domain/user-settings";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const { service } = await userSettingsContainer();
  return ok({ preferences: await service.preferences(session.userId) }, request);
});

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const patch = (await request.json()) as UserPreferencesInput;
  const { service } = await userSettingsContainer();
  return ok({ preferences: await service.updatePreferences(session.userId, patch, createRequestContext(request).correlationId) }, request);
});

