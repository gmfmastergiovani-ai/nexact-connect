import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

const ids=(request:Request)=>{const parts=new URL(request.url).pathname.split("/");return{fileId:parts.at(-3)!,versionId:parts.at(-1)!};};

export const GET=withApiHandler(async request=>{const session=await requireSession(request),{fileId,versionId}=ids(request);return ok({version:await (await cloudContainer()).version(session.userId,fileId,versionId)},request);});
