import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { ProjectService } from "../application/project-service";
import { D1ProjectRepository } from "../infrastructure/d1-project-repository";

export async function projectContainer() {
  const repository = new D1ProjectRepository(await getRuntimeDatabase());
  return { repository, service: new ProjectService(repository) };
}
