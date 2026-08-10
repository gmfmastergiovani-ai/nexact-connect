import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
const fileId=(request:Request)=>new URL(request.url).pathname.split("/").at(-2)!;
export const GET=withApiHandler(async request=>{const session=await requireSession(request);return ok({versions:await (await cloudContainer()).versions(session.userId,fileId(request))},request);});
export const POST=withApiHandler(async request=>{const session=await requireSession(request),form=await request.formData(),file=form.get("file"),expectedVersion=Number(form.get("expectedVersion")),reason=String(form.get("reason")??"upload");if(!(file instanceof File))throw new TypeError("file is required");return ok({file:await (await cloudContainer()).uploadVersion(session.userId,fileId(request),file,expectedVersion,reason,request.headers.get("x-correlation-id")!)},request,{status:201});});
