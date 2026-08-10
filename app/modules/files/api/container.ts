import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { FileService } from "../application/file-service";
import { D1FileRepository } from "../infrastructure/d1-file-repository";
import { R2FileStorage } from "../infrastructure/r2-file-storage";
import { notificationContainer } from "@/app/modules/notifications/api/container";

export async function fileContainer() {
  const { env } = await import("cloudflare:workers");
  const bucket = (env as unknown as { FILES?: R2Bucket }).FILES;
  if (!bucket) throw new Error("Required R2 binding FILES is not configured");
  return new FileService(new D1FileRepository(await getRuntimeDatabase()), new R2FileStorage(bucket),await notificationContainer());
}
