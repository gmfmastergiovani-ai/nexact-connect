import { ok,withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic="force-dynamic";
export const GET=withApiHandler(async request=>{const session=await requireSession(request),url=new URL(request.url),folder=url.searchParams.has("folderId")?url.searchParams.get("folderId"):undefined,query=url.searchParams.get("q")?.trim();if(query&&query.length>120)throw new ValidationError("Search is too long");return ok(await (await cloudContainer()).list(session.userId,{folderId:folder,query,trashed:url.searchParams.get("trash")==="true"}),request);});
export const POST=withApiHandler(async request=>{const session=await requireSession(request);await enforceRateLimit(await getRuntimeDatabase(),"cloud.upload",session.userId,30,3600);const form=await request.formData(),file=form.get("file"),folderId=String(form.get("folderId")??"")||null;if(!(file instanceof File))throw new ValidationError("Arquivo não informado");return ok({file:await (await cloudContainer()).upload(session.userId,file,folderId,request.headers.get("x-correlation-id")!,request.headers.get("idempotency-key"))},request,{status:201});});
