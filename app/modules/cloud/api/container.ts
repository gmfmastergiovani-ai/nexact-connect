import { getConfig } from "@/app/core/config";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { CloudService } from "../application/cloud-service";
import { CloudAuthorizationService } from "../application/authorization-service";
import { D1CloudRepository } from "../infrastructure/d1-cloud-repository";
import { D1AuthorizationRepository } from "../infrastructure/d1-authorization-repository";
import { R2ObjectStorage } from "../infrastructure/r2-object-storage";
import { D1NotificationRepository } from "@/app/modules/notifications/infrastructure/d1-notification-repository";
import { InAppNotificationProvider } from "@/app/modules/notifications/infrastructure/in-app-provider";
import { NotificationService } from "@/app/modules/notifications/application/notification-service";
export async function cloudContainer(){const {env}=await import("cloudflare:workers");const bucket=(env as unknown as {FILES?:R2Bucket}).FILES;if(!bucket)throw new Error("Required R2 binding FILES is not configured");const db=await getRuntimeDatabase(),notificationsRepository=new D1NotificationRepository(db),notifications=new NotificationService(notificationsRepository,new InAppNotificationProvider(notificationsRepository));return new CloudService(new D1CloudRepository(db),new R2ObjectStorage(bucket),getConfig().cloud.defaultQuotaBytes,new CloudAuthorizationService(new D1AuthorizationRepository(db),notifications));}
