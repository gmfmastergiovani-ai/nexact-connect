import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { FileService } from "../application/file-service";
import { D1FileRepository } from "../infrastructure/d1-file-repository";
import { notificationContainer } from "@/app/modules/notifications/api/container";
import { cloudContainer } from "@/app/modules/cloud/api/container";

export async function fileContainer() {
  return new FileService(new D1FileRepository(await getRuntimeDatabase()), await cloudContainer(),await notificationContainer());
}
