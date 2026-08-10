import type { ValidatedUpload } from "../domain/file";
import type { FileStoragePort } from "../application/ports";

export class R2FileStorage implements FileStoragePort {
  readonly provider = "r2";
  constructor(private readonly bucket: R2Bucket) {}

  async put(key: string, upload: ValidatedUpload) {
    await this.bucket.put(key, upload.bytes, {
      httpMetadata: { contentType: upload.mimeType, contentDisposition: "attachment" },
      customMetadata: { checksumSha256: upload.checksumSha256 },
    });
  }

  async get(key: string) {
    const object = await this.bucket.get(key);
    return object ? { body: object.body, size: object.size, etag: object.etag } : null;
  }

  async delete(key: string) { await this.bucket.delete(key); }
}
