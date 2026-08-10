import { getConfig } from "@/app/core/config";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { CloudService } from "../application/cloud-service";
import { D1CloudRepository } from "../infrastructure/d1-cloud-repository";
import { R2ObjectStorage } from "../infrastructure/r2-object-storage";
export async function cloudContainer(){const {env}=await import("cloudflare:workers");const bucket=(env as unknown as {FILES?:R2Bucket}).FILES;if(!bucket)throw new Error("Required R2 binding FILES is not configured");return new CloudService(new D1CloudRepository(await getRuntimeDatabase()),new R2ObjectStorage(bucket),getConfig().cloud.defaultQuotaBytes);}
