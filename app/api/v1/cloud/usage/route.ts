import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);return ok({space:await (await cloudContainer()).usage(session.userId)},request);});
