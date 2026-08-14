import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { TechnicalContextService } from "../application/technical-context-service";
import { D1TechnicalContextRepository } from "../infrastructure/d1-technical-context-repository";
import { D1NotificationRepository } from "@/app/modules/notifications/infrastructure/d1-notification-repository";
import { InAppNotificationProvider } from "@/app/modules/notifications/infrastructure/in-app-provider";
import { NotificationService } from "@/app/modules/notifications/application/notification-service";
import { D1ReviewRepository } from "../infrastructure/d1-review-repository";
import { ReviewService } from "../application/review-service";
import { D1DecisionRepository } from "../infrastructure/d1-decision-repository";
import { DecisionService } from "../application/decision-service";
import { D1TechnicalCenterRepository } from "../infrastructure/d1-technical-center-repository";
import { TechnicalCenterService } from "../application/technical-center-service";
export async function technicalContextContainer() {
  const db = await getRuntimeDatabase(),
    repository = new D1TechnicalContextRepository(db),
    reviewRepository = new D1ReviewRepository(db),
    decisionRepository = new D1DecisionRepository(db),
    centerRepository = new D1TechnicalCenterRepository(db),
    notificationRepository = new D1NotificationRepository(db),
    notifications = new NotificationService(
      notificationRepository,
      new InAppNotificationProvider(notificationRepository),
    );
  return {
    repository,
    reviewRepository,
    decisionRepository,
    service: new TechnicalContextService(repository, notifications),
    reviews: new ReviewService(reviewRepository, notifications),
    decisions: new DecisionService(decisionRepository, notifications),
    center: new TechnicalCenterService(centerRepository),
  };
}
