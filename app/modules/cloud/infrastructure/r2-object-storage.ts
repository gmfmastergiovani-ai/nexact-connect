import { AppError } from "@/app/core/http/errors";
import type { CloudUpload } from "../domain/cloud";
import type { ObjectStorageProvider } from "../application/ports";

export class R2ObjectStorage implements ObjectStorageProvider {
  readonly provider = "r2";
  constructor(private readonly bucket: R2Bucket) {}

  put(key: string, upload: CloudUpload) {
    return this.operation("put", async () => { await this.bucket.put(key, upload.bytes, { httpMetadata:{ contentType:upload.mimeType, contentDisposition:"attachment" }, customMetadata:{ checksumSha256:upload.checksumSha256 } }); });
  }

  async get(key: string) {
    return this.operation("get", async () => { const object = await this.bucket.get(key); return object ? { body:object.body, size:object.size, etag:object.etag } : null; });
  }

  async stat(key: string) {
    return this.operation("head", async () => { const object = await this.bucket.head(key); return object ? { size:object.size, checksumSha256:object.customMetadata?.checksumSha256 ?? null } : null; });
  }

  delete(key: string) {
    return this.operation("delete", async () => { await this.bucket.delete(key); });
  }

  private async operation<T>(operation: "put" | "get" | "head" | "delete", execute: () => Promise<T>): Promise<T> {
    try { return await execute(); }
    catch { throw new AppError("CLOUD_PROVIDER_UNAVAILABLE", "Cloud object storage is temporarily unavailable", 503, { operation }); }
  }
}
