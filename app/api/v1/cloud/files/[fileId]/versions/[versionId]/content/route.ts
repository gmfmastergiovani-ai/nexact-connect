import { withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudDownload } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

const ids=(request:Request)=>{const parts=new URL(request.url).pathname.split("/");return{fileId:parts.at(-4)!,versionId:parts.at(-2)!};};

export const GET=withApiHandler(async request=>{const session=await requireSession(request);await limitCloudDownload(session.userId);const {fileId,versionId}=ids(request),{file,version,stored}=await (await cloudContainer()).downloadVersion(session.userId,fileId,versionId,request.headers.get("x-correlation-id")!),name=`v${version.versionNumber}-${file.displayName}`,ascii=name.replace(/[^a-zA-Z0-9._-]/g,"_");return new Response(stored.body,{headers:{"content-type":version.mimeType,"content-length":String(stored.size),"content-disposition":`attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,"cache-control":"private, no-store","x-content-type-options":"nosniff",etag:stored.etag,"x-nexact-revision-id":version.revisionId}});});
