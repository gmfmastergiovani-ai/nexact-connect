import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { activityContainer } from "@/app/modules/activity/api/container";
import type { ActivityCategory } from "@/app/modules/activity/domain/activity";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request),url=new URL(request.url);await enforceRateLimit(await getRuntimeDatabase(),"activity.read",session.userId,180,60);const workspaceId=url.searchParams.get("workspaceId")??"",projectId=url.searchParams.get("projectId")??undefined;const result=await(await activityContainer()).list(session.userId,{workspaceId,projectId,cursor:url.searchParams.get("cursor")??undefined,limit:Math.min(Math.max(Number(url.searchParams.get("limit")??20),1),50),category:(url.searchParams.get("category")??undefined) as ActivityCategory|undefined,actorId:url.searchParams.get("actorId")??undefined,resourceType:url.searchParams.get("resourceType")??undefined,from:url.searchParams.get("from")??undefined,to:url.searchParams.get("to")??undefined});return ok(result,request);});
