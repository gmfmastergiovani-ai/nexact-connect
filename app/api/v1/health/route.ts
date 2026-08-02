import { getConfig } from "@/app/core/config";
import { ok, withApiHandler } from "@/app/core/http/api-handler";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const config = getConfig();
  return ok(
    {
      status: "healthy",
      service: config.appName,
      version: config.appVersion,
      environment: config.environment,
      timestamp: new Date().toISOString(),
    },
    request,
  );
});

