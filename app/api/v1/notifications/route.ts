import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { notificationContainer } from "@/app/modules/notifications/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);const url=new URL(request.url);return ok(await (await notificationContainer()).list(session.userId,url.searchParams.get("cursor")??undefined,Number(url.searchParams.get("limit")??20)),request);});
