import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { notificationContainer } from "@/app/modules/notifications/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
const id=(request:Request)=>decodeURIComponent(new URL(request.url).pathname.split("/").at(-2)!);
export const PATCH=withApiHandler(async request=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"notifications.read",session.userId,180,60);await (await notificationContainer()).markRead(id(request),session.userId);return ok({id:id(request),read:true},request);});
