import { UnauthorizedError } from "@/app/core/http/errors";
import { cadIntegrationContainer } from "./container";

export function readCadSessionToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("NexactSession ")) return null;
  const token = authorization.slice("NexactSession ".length).trim();
  return token.length >= 64 && token.length <= 256 ? token : null;
}

export async function requireCadSession(request: Request) {
  const token = readCadSessionToken(request);
  if (!token) throw new UnauthorizedError("A valid NexactCAD session is required");
  const container = await cadIntegrationContainer();
  const auth = await container.identity.sessions.findByToken(token);
  if (!auth) throw new UnauthorizedError("NexactCAD session is expired or revoked");
  const cad = await container.repository.findSession(auth.id);
  if (!cad || cad.userId !== auth.userId) throw new UnauthorizedError("NexactCAD session is expired or revoked");
  return { ...container, token, session: { authSessionId: auth.id, userId: auth.userId, cad } };
}
