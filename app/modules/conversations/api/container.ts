import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { D1ConversationRepository } from "../infrastructure/d1-conversation-repository";
import { ConversationService } from "../application/conversation-service";

export async function conversationContainer() {
  const connection = await getRuntimeDatabase();
  return new ConversationService(new D1ConversationRepository(connection));
}
