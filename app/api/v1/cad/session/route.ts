import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { cadIntegrationContainer } from "@/app/modules/cad-integration/api/container";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic = "force-dynamic";
const correlation = (request:Request) => request.headers.get("x-correlation-id") ?? createRequestContext(request).correlationId;

export const POST = withApiHandler(async(request)=>{
  const container=await cadIntegrationContainer();
  const key=request.headers.get("cf-connecting-ip")??"unknown";
  await enforceRateLimit(container.db,"cad.auth",key,10,60);
  const body=await request.json().catch(()=>null) as {client?:unknown}|null;
  if(!body?.client||Object.keys(body).some(key=>key!=="client"))throw new ValidationError("Only client may be supplied");
  const client=container.service.negotiate(body.client);
  const established=await container.identity.service.login(request,{fingerprint:`nexactcad-instance:${client.applicationInstanceId}`,platform:client.platform,clientName:"NexactCAD Desktop"},correlation(request));
  try {
    const cad=await container.repository.registerSession(established.session.id,established.session.userId,client,client.negotiatedCapabilities,correlation(request));
    return ok({tokenType:"NexactSession",accessToken:established.rawToken,session:cad,capabilityNegotiation:container.service.capabilities(client.applicationVersion)},request,{status:201});
  } catch(error) {
    await container.identity.sessions.revoke(established.rawToken,"cad_registration_failed",correlation(request));
    throw error;
  }
});

export const GET=withApiHandler(async(request)=>{const {db,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.session.read",`${session.userId}:${session.cad.applicationInstanceId}`,60,60);return ok({session:session.cad},request);});
export const DELETE=withApiHandler(async(request)=>{const {db,identity,repository,token,session}=await requireCadSession(request);await enforceRateLimit(db,"cad.session.logout",`${session.userId}:${session.cad.applicationInstanceId}`,10,60);await repository.revokeSession(session.authSessionId,session.userId,correlation(request));await identity.sessions.revoke(token,"cad_logout",correlation(request));return ok({revoked:true},request);});
