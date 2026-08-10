import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { requireSession } from "@/app/modules/identity/api/require-session";
import { searchContainer } from "@/app/modules/search/api/container";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"search.global",session.userId,90,60);const u=new URL(request.url);return ok(await (await searchContainer()).search({userId:session.userId,q:u.searchParams.get("q")??"",type:u.searchParams.get("type")??undefined,from:u.searchParams.get("from")??undefined,cursor:u.searchParams.get("cursor")??undefined,limit:Number(u.searchParams.get("limit")??20)}),request);});
