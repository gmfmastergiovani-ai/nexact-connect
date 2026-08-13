import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { D1ActivityService } from "../infrastructure/d1-activity-service";
export async function activityContainer(){return new D1ActivityService(await getRuntimeDatabase());}
