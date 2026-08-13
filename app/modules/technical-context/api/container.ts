import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { TechnicalContextService } from "../application/technical-context-service";
import { D1TechnicalContextRepository } from "../infrastructure/d1-technical-context-repository";
import { D1NotificationRepository } from "@/app/modules/notifications/infrastructure/d1-notification-repository";
import { InAppNotificationProvider } from "@/app/modules/notifications/infrastructure/in-app-provider";
import { NotificationService } from "@/app/modules/notifications/application/notification-service";
export async function technicalContextContainer(){const db=await getRuntimeDatabase(),repository=new D1TechnicalContextRepository(db),notificationRepository=new D1NotificationRepository(db),notifications=new NotificationService(notificationRepository,new InAppNotificationProvider(notificationRepository));return{repository,service:new TechnicalContextService(repository,notifications)};}
