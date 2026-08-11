import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudMutation } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

const id=(request:Request)=>new URL(request.url).pathname.split("/").at(-2)!;
export const POST=withApiHandler(async request=>{const session=await requireSession(request);await limitCloudMutation(session.userId);const input=await request.json() as {folderId?:string|null;name?:string};return ok({file:await (await cloudContainer()).copyFile(session.userId,id(request),input,request.headers.get("x-correlation-id")!)},request,{status:201});});
