import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { notificationContainer } from "@/app/modules/notifications/api/container";
import type { NotificationPreferences } from "@/app/modules/notifications/domain/notification";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);return ok({preferences:await (await notificationContainer()).preferences(session.userId)},request);});
export const PUT=withApiHandler(async request=>{const session=await requireSession(request);const patch=await request.json() as Partial<NotificationPreferences>;return ok({preferences:await (await notificationContainer()).updatePreferences(session.userId,patch)},request);});
