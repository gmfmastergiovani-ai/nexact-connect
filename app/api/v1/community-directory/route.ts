import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request),url=new URL(request.url);await enforceRateLimit(await getRuntimeDatabase(),"communities.directory",session.userId,90,60);return ok(await (await communityContainer()).directory.directory(session.userId,{q:url.searchParams.get("q")??undefined,category:url.searchParams.get("category")??undefined,language:url.searchParams.get("language")??undefined,visibility:url.searchParams.get("visibility")??undefined,membership:url.searchParams.get("membership")??undefined,trust:url.searchParams.get("trust")??undefined,sort:url.searchParams.get("sort")??undefined,cursor:url.searchParams.get("cursor")??undefined,limit:Number(url.searchParams.get("limit")??18)}),request);});
