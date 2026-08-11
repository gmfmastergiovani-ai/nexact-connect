import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";

export async function limitCloudAccess(userId: string, mutation: boolean) {
  await enforceRateLimit(
    await getRuntimeDatabase(),
    mutation ? "cloud.access.mutation" : "cloud.access.read",
    userId,
    mutation ? 60 : 180,
    60,
  );
}

export async function limitCloudDownload(userId: string) {
  await enforceRateLimit(await getRuntimeDatabase(), "cloud.download", userId, 240, 60);
}

export async function limitCloudMutation(userId: string) {
  await enforceRateLimit(await getRuntimeDatabase(), "cloud.metadata.mutation", userId, 120, 60);
}

export async function limitCloudVersionUpload(userId: string) {
  await enforceRateLimit(await getRuntimeDatabase(), "cloud.version.content", userId, 30, 3_600);
}

export async function limitCloudIntegrity(userId: string) {
  await enforceRateLimit(await getRuntimeDatabase(), "cloud.integrity", userId, 6, 3_600);
}
