import { UnauthorizedError } from "@/app/core/http/errors";
import { identityContainer } from "../api/container";
import { readSessionCookie } from "../api/session-cookie";

export async function requireSession(request: Request) {
  const token = readSessionCookie(request);
  if (!token) throw new UnauthorizedError();
  const { sessions } = await identityContainer();
  const session = await sessions.findByToken(token);
  if (!session) throw new UnauthorizedError("Session is expired or revoked");
  return session;
}
