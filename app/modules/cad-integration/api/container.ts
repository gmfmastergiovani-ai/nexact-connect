import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { identityContainer } from "@/app/modules/identity/api/container";
import { D1ProjectRepository } from "@/app/modules/projects/infrastructure/d1-project-repository";
import { CadIntegrationService } from "../application/cad-integration-service";
import { D1CadIntegrationRepository } from "../infrastructure/d1-cad-integration-repository";

export async function cadIntegrationContainer() {
  const db = await getRuntimeDatabase();
  const identity = await identityContainer();
  const repository = new D1CadIntegrationRepository(db);
  return { db, identity, repository, service: new CadIntegrationService(repository, new D1ProjectRepository(db)) };
}
