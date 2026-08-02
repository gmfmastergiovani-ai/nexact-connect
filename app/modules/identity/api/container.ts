import { D1SessionRepository } from "../infrastructure/d1-session-repository";
import { NexactIdProvider } from "../infrastructure/nexact-id-provider";
import { SessionService } from "../application/session-service";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export async function identityContainer() {
  const provider = new NexactIdProvider();
  const connection = await getRuntimeDatabase();
  const sessions = new D1SessionRepository(connection);
  return { provider, sessions, service: new SessionService(provider, sessions) };
}
