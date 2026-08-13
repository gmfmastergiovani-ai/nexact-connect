import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { AccessService } from "../infrastructure/d1-access-service";
export async function accessContainer(){return new AccessService(await getRuntimeDatabase());}
