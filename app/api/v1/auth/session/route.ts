import { getConfig } from "@/app/core/config";
import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { UnauthorizedError, ValidationError } from "@/app/core/http/errors";
import { createRequestContext } from "@/app/core/observability/request-context";
import { identityContainer } from "@/app/modules/identity/api/container";
import { clearSessionCookie, createSessionCookie, readSessionCookie } from "@/app/modules/identity/api/session-cookie";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export const dynamic = "force-dynamic";

function correlationId(request: Request): string {
  return request.headers.get("x-correlation-id") ?? createRequestContext(request).correlationId;
}

export const POST = withApiHandler(async (request) => {
  const config = getConfig();
  const clientKey = request.headers.get("cf-connecting-ip")
    ?? (config.environment === "development" ? request.headers.get("x-nexact-development-subject") : null)
    ?? "unknown";
  await enforceRateLimit(await getRuntimeDatabase(), "auth.login", clientKey, 10, 60);
  const body = (await request.json().catch(() => null)) as
    | { device?: { fingerprint?: string; platform?: string; clientName?: string; approximateLocation?: string } }
    | null;
  if (!body?.device) throw new ValidationError("Device information is required");
  const { fingerprint, platform, clientName, approximateLocation } = body.device;
  if (!fingerprint || !platform || !clientName) {
    throw new ValidationError("fingerprint, platform and clientName are required");
  }
  const { service } = await identityContainer();
  const result = await service.login(
    request,
    { fingerprint, platform, clientName, approximateLocation },
    correlationId(request),
  );
  const secure = config.environment !== "development";
  const response = ok({ session: result.session }, request, { status: 201 });
  response.headers.append("set-cookie", createSessionCookie(result.rawToken, secure));
  return response;
});

export const GET = withApiHandler(async (request) => {
  const token = readSessionCookie(request);
  if (!token) throw new UnauthorizedError();
  const { sessions } = await identityContainer();
  const session = await sessions.findByToken(token);
  if (!session) throw new UnauthorizedError("Session is expired or revoked");
  return ok({ session }, request);
});

export const DELETE = withApiHandler(async (request) => {
  const token = readSessionCookie(request);
  if (!token) throw new UnauthorizedError();
  const { sessions, provider } = await identityContainer();
  const active = await sessions.findByToken(token);
  if (!active) throw new UnauthorizedError("Session is expired or revoked");
  const all = new URL(request.url).searchParams.get("all") === "true";
  const revoked = all
    ? await sessions.revokeAllForUser(active.userId, "user_logout_all", correlationId(request))
    : Number(await sessions.revoke(token, "user_logout", correlationId(request)));
  const response = ok(
    { revoked, logoutUrl: provider.logoutUrl(new URL("/", request.url).href) },
    request,
  );
  response.headers.append("set-cookie", clearSessionCookie(getConfig().environment !== "development"));
  return response;
});
