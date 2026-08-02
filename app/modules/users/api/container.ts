import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { UserSettingsService } from "../application/user-settings-service";
import { D1UserSettingsRepository } from "../infrastructure/d1-user-settings-repository";

export async function userSettingsContainer() {
  const repository = new D1UserSettingsRepository(await getRuntimeDatabase());
  return { repository, service: new UserSettingsService(repository) };
}
