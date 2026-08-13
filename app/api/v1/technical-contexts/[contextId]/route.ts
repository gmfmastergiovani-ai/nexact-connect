import { ok,withApiHandler } from "@/app/core/http/api-handler";import { createRequestContext } from "@/app/core/observability/request-context";import { requireSession } from "@/app/modules/identity/api/require-session";import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
export const dynamic="force-dynamic";const id=(r:Request)=>{const p=new URL(r.url).pathname.split("/");return p[p.indexOf("technical-contexts")+1];};
export const GET=withApiHandler(async request=>{const s=await requireSession(request);return ok({context:await(await technicalContextContainer()).service.getContext(id(request),s.userId)},request);});
export const DELETE=withApiHandler(async request=>{const s=await requireSession(request);return ok({context:await(await technicalContextContainer()).service.archiveContext(id(request),s.userId,createRequestContext(request).correlationId)},request);});

