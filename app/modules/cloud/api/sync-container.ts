import { getConfig } from "@/app/core/config";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { CloudService } from "../application/cloud-service";
import { CloudAuthorizationService } from "../application/authorization-service";
import { CloudSyncService } from "../application/sync-service";
import { D1CloudRepository } from "../infrastructure/d1-cloud-repository";
import { D1AuthorizationRepository } from "../infrastructure/d1-authorization-repository";
import { D1SyncRepository } from "../infrastructure/d1-sync-repository";
import { R2ObjectStorage } from "../infrastructure/r2-object-storage";
export async function cloudSyncContainer(){const {env}=await import("cloudflare:workers"),bucket=(env as unknown as {FILES?:R2Bucket}).FILES;if(!bucket)throw new Error("Required R2 binding FILES is not configured");const db=await getRuntimeDatabase(),cloud=new CloudService(new D1CloudRepository(db),new R2ObjectStorage(bucket),getConfig().cloud.defaultQuotaBytes,new CloudAuthorizationService(new D1AuthorizationRepository(db)));return new CloudSyncService(cloud,new D1SyncRepository(db));}
