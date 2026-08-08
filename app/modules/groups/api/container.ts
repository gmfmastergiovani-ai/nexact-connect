import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { GroupService } from "../application/group-service";
import { D1GroupRepository } from "../infrastructure/d1-group-repository";

export async function groupContainer() {
  const repository = new D1GroupRepository(await getRuntimeDatabase());
  return new GroupService(repository);
}
