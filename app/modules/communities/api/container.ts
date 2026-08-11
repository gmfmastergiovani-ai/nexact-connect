import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { CommunityService } from "../application/community-service";
import { D1CommunityRepository } from "../infrastructure/d1-community-repository";
import { D1CommunityMembershipRepository } from "../infrastructure/d1-community-membership-repository";
import { MembershipService } from "../application/membership-service";
import { NotificationService } from "@/app/modules/notifications/application/notification-service";
import { D1NotificationRepository } from "@/app/modules/notifications/infrastructure/d1-notification-repository";
import { InAppNotificationProvider } from "@/app/modules/notifications/infrastructure/in-app-provider";
import { CommunityContentService } from "../infrastructure/community-content-service";
import { CommunityDirectoryService } from "../infrastructure/community-directory-service";
import { CommunityTrustService } from "../infrastructure/community-trust-service";

export async function communityContainer() {
  const database = await getRuntimeDatabase();
  const repository = new D1CommunityRepository(database);
  const membershipRepository = new D1CommunityMembershipRepository(database);
  const notificationsRepository = new D1NotificationRepository(database);
  const notifications = new NotificationService(notificationsRepository, new InAppNotificationProvider(notificationsRepository));
  return { repository, service: new CommunityService(repository), membershipRepository, memberships: new MembershipService(membershipRepository, notifications), content: new CommunityContentService(database, notifications), directory: new CommunityDirectoryService(database), trust: new CommunityTrustService(database) };
}
