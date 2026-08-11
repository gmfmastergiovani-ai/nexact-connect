import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudVersionUpload } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";
const fileId=(request:Request)=>new URL(request.url).pathname.split("/").at(-2)!;
export const GET=withApiHandler(async request=>{const session=await requireSession(request),url=new URL(request.url),limit=Number(url.searchParams.get("limit")??25),cursor=url.searchParams.get("cursor");return ok(await (await cloudContainer()).versions(session.userId,fileId(request),{limit,cursor}),request);});
export const POST=withApiHandler(async request=>{const session=await requireSession(request);await limitCloudVersionUpload(session.userId);const form=await request.formData(),file=form.get("file"),expectedRevision=String(form.get("expectedRevision")??""),comment=form.get("comment");if(!(file instanceof File))throw new TypeError("file is required");return ok(await (await cloudContainer()).uploadVersion(session.userId,fileId(request),file,expectedRevision,comment,"web",request.headers.get("x-correlation-id")!,request.headers.get("idempotency-key")),request,{status:201});});
