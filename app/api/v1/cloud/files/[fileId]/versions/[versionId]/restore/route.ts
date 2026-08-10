import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
const ids=(request:Request)=>{const parts=new URL(request.url).pathname.split("/");return{fileId:parts.at(-4)!,versionId:parts.at(-2)!};};
export const POST=withApiHandler(async request=>{const session=await requireSession(request),input=await request.json() as {expectedVersion:number},{fileId,versionId}=ids(request);return ok({file:await (await cloudContainer()).restoreVersion(session.userId,fileId,versionId,input.expectedVersion,request.headers.get("x-correlation-id")!)},request);});
