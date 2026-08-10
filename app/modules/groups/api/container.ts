import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { GroupService } from "../application/group-service";
import { D1GroupRepository } from "../infrastructure/d1-group-repository";
import { notificationContainer } from "@/app/modules/notifications/api/container";

export async function groupContainer() {
  const repository = new D1GroupRepository(await getRuntimeDatabase());
  return new GroupService(repository,await notificationContainer());
}
