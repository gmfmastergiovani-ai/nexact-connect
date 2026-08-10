import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { SearchService } from "../application/search-service";
import { databaseSearchProviders } from "../infrastructure/database-search-providers";
export async function searchContainer(){const db=await getRuntimeDatabase();return new SearchService(databaseSearchProviders(db));}
