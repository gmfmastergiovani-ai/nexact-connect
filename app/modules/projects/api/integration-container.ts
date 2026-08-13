import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { ProjectIntegrationService } from "../infrastructure/project-integration-service";
import { D1ProjectRepository } from "../infrastructure/d1-project-repository";
export async function projectIntegrationContainer(){const db=await getRuntimeDatabase();return new ProjectIntegrationService(db,new D1ProjectRepository(db));}
