import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { CommunityService } from "../application/community-service";
import { D1CommunityRepository } from "../infrastructure/d1-community-repository";

export async function communityContainer() {
  const repository = new D1CommunityRepository(await getRuntimeDatabase());
  return { repository, service: new CommunityService(repository) };
}

