import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { notificationContainer } from "@/app/modules/notifications/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);return ok({unreadCount:await (await notificationContainer()).unreadCount(session.userId)},request);});
