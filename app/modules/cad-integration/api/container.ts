import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { identityContainer } from "@/app/modules/identity/api/container";
import { D1ProjectRepository } from "@/app/modules/projects/infrastructure/d1-project-repository";
import { CadIntegrationService } from "../application/cad-integration-service";
import { D1CadIntegrationRepository } from "../infrastructure/d1-cad-integration-repository";
import { D1CadCloudBindingRepository } from "../infrastructure/d1-cad-cloud-binding-repository";
import { CadCloudService } from "../application/cad-cloud-service";
import { cloudContainer } from "@/app/modules/cloud/api/container";
import { technicalContextContainer } from "@/app/modules/technical-context/api/container";
import { searchContainer } from "@/app/modules/search/api/container";
import { ContextualSearchFilter } from "@/app/modules/search/infrastructure/contextual-search-filter";
import { CadTechnicalContextService } from "../application/cad-technical-context-service";
import { D1CadTechnicalProjectionRepository } from "../infrastructure/d1-cad-technical-projection-repository";
import { CadCollaborationService } from "../application/cad-collaboration-service";
import { D1CadCollaborationRepository } from "../infrastructure/d1-cad-collaboration-repository";
import { CadDeepLinkService } from "../application/cad-deep-link-service";
import { D1CadDeepLinkProjection } from "../infrastructure/d1-cad-deep-link-projection";

export async function cadIntegrationContainer() {
  const db = await getRuntimeDatabase();
  const identity = await identityContainer();
  const repository = new D1CadIntegrationRepository(db);
  const projects=new D1ProjectRepository(db),cloud=await cloudContainer(),bindings=new D1CadCloudBindingRepository(db),technical=await technicalContextContainer();
  return { db, identity, repository, service: new CadIntegrationService(repository,projects), cloudService:new CadCloudService(bindings,repository,projects,cloud), technicalService:new CadTechnicalContextService(bindings,repository,projects,cloud,new D1CadTechnicalProjectionRepository(db),{technical:technical.service,reviews:technical.reviews,decisions:technical.decisions,search:await searchContainer(),searchFilter:new ContextualSearchFilter(db)}), collaborationService:new CadCollaborationService(new D1CadCollaborationRepository(db),repository,bindings,projects,cloud), deepLinkService:new CadDeepLinkService(projects,cloud,new D1CadDeepLinkProjection(db)) };
}
