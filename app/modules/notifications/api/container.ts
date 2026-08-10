import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { NotificationService } from "../application/notification-service";
import { D1NotificationRepository } from "../infrastructure/d1-notification-repository";
import { InAppNotificationProvider } from "../infrastructure/in-app-provider";
export async function notificationContainer(){ const repository=new D1NotificationRepository(await getRuntimeDatabase()); return new NotificationService(repository,new InAppNotificationProvider(repository)); }
