import type { NotificationDeliveryProvider, NotificationRepositoryPort } from "../application/ports";
export class InAppNotificationProvider implements NotificationDeliveryProvider {
  readonly channel = "in_app" as const;
  constructor(private readonly repository: NotificationRepositoryPort) {}
  deliver = (id:string) => this.repository.markDelivered(id);
}
