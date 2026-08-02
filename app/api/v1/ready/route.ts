import { getConfig } from "@/app/core/config";
import { ok, withApiHandler } from "@/app/core/http/api-handler";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const config = getConfig();
  return ok(
    {
      status: "ready",
      service: config.appName,
      checks: { configuration: "ok" },
    },
    request,
  );
});

