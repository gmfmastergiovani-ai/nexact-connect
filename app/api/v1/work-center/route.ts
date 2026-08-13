import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { activityContainer } from "@/app/modules/activity/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request),db=await getRuntimeDatabase(),url=new URL(request.url);await enforceRateLimit(db,"work-center.read",session.userId,120,60);let workspaceId=url.searchParams.get("workspaceId")??"";if(!workspaceId)workspaceId=(await db.prepare("SELECT active_workspace_id workspaceId FROM workspace_preferences WHERE user_id=?").bind(session.userId).first<{workspaceId:string}>())?.workspaceId??"";return ok(await(await activityContainer()).workCenter(session.userId,workspaceId),request);});
