import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { WorkspaceService } from "../application/workspace-service";
import { D1WorkspaceRepository } from "../infrastructure/d1-workspace-repository";

export async function workspaceContainer() {
  const repository = new D1WorkspaceRepository(await getRuntimeDatabase());
  return { repository, service: new WorkspaceService(repository) };
}

