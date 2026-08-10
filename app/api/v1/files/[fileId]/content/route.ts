import { withApiHandler } from "@/app/core/http/api-handler";
import { fileContainer } from "@/app/modules/files/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const fileId = new URL(request.url).pathname.split("/").at(-2)!;
  const { file, object } = await (await fileContainer()).download(fileId,session.userId,request.headers.get("x-correlation-id")!);
  const asciiName = file.displayName.replace(/[^a-zA-Z0-9._-]/g,"_");
  return new Response(object.body, { headers: {
    "content-type": file.mimeType,
    "content-length": String(object.size),
    "content-disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.displayName)}`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    etag: object.etag,
  } });
});
