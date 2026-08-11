import { withApiHandler } from "@/app/core/http/api-handler";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { limitCloudDownload } from "@/app/modules/cloud/api/rate-limit";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const GET = withApiHandler(async request => {
  const session = await requireSession(request), fileId = new URL(request.url).pathname.split("/").at(-2)!;
  await limitCloudDownload(session.userId);
  const { file, stored } = await (await cloudContainer()).download(session.userId, fileId, request.headers.get("x-correlation-id")!), ascii = file.displayName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return new Response(stored.body, { headers: { "content-type":file.mimeType, "content-length":String(stored.size), "content-disposition":`attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.displayName)}`, "cache-control":"private, no-store", "x-content-type-options":"nosniff", etag:stored.etag } });
});
