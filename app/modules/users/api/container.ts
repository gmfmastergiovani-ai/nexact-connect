import { ensureDatabase } from "@/db/bootstrap";
import { UserSettingsService } from "../application/user-settings-service";
import { D1UserSettingsRepository } from "../infrastructure/d1-user-settings-repository";

export async function userSettingsContainer() {
  const { env } = await import("cloudflare:workers");
  const runtime = env as unknown as { DB: D1Database };
  await ensureDatabase(runtime.DB);
  const repository = new D1UserSettingsRepository(runtime.DB);
  return { repository, service: new UserSettingsService(repository) };
}

