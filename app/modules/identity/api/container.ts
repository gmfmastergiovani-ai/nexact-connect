import { D1SessionRepository } from "../infrastructure/d1-session-repository";
import { NexactIdProvider } from "../infrastructure/nexact-id-provider";
import { SessionService } from "../application/session-service";
import { ensureDatabase } from "@/db/bootstrap";

export async function identityContainer() {
  const { env } = await import("cloudflare:workers");
  const provider = new NexactIdProvider();
  const runtime = env as unknown as { DB: D1Database };
  await ensureDatabase(runtime.DB);
  const sessions = new D1SessionRepository(runtime.DB);
  return { provider, sessions, service: new SessionService(provider, sessions) };
}
