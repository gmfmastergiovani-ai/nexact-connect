import { ensureDatabase } from "@/db/bootstrap";
import { D1ConversationRepository } from "../infrastructure/d1-conversation-repository";
import { ConversationService } from "../application/conversation-service";

export async function conversationContainer() {
  const { env } = await import("cloudflare:workers");
  const connection = (env as unknown as { DB: D1Database }).DB;
  await ensureDatabase(connection);
  return new ConversationService(new D1ConversationRepository(connection));
}
