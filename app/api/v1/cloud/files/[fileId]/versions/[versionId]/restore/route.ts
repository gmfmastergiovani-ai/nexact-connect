import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudMutation } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";
const ids=(request:Request)=>{const parts=new URL(request.url).pathname.split("/");return{fileId:parts.at(-4)!,versionId:parts.at(-2)!};};
export const POST=withApiHandler(async request=>{const session=await requireSession(request);await limitCloudMutation(session.userId);const input=await request.json() as {expectedRevision:string;comment?:string},{fileId,versionId}=ids(request);return ok(await (await cloudContainer()).restoreVersion(session.userId,fileId,versionId,input.expectedRevision,input.comment,"web",request.headers.get("x-correlation-id")!),request,{status:201});});
