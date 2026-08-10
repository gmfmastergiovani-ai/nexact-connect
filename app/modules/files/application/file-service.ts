import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { FileContextType, ValidatedUpload } from "../domain/file";
import type { FileMetadataRepositoryPort, FileStoragePort } from "./ports";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
  txt: "text/plain", csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const safeName = (value: string) => value.normalize("NFKC").replace(/[\\/\0<>:"|?*\u0000-\u001f]/g, "_").replace(/\s+/g, " ").trim().slice(0, 180);
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");

function hasExpectedSignature(extension: string, bytes: Uint8Array): boolean {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value);
  if (extension === "pdf") return starts(0x25, 0x50, 0x44, 0x46);
  if (extension === "png") return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (extension === "jpg" || extension === "jpeg") return starts(0xff, 0xd8, 0xff);
  if (extension === "gif") return starts(0x47, 0x49, 0x46, 0x38);
  if (extension === "webp") return starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (["docx", "xlsx", "pptx"].includes(extension)) return starts(0x50, 0x4b, 0x03, 0x04);
  return extension === "txt" || extension === "csv";
}

async function validateFile(file: File): Promise<ValidatedUpload> {
  if (!(file instanceof File) || file.size <= 0 || file.size > MAX_FILE_BYTES) throw new ValidationError("Arquivo vazio ou acima do limite de 20 MB");
  const displayName = safeName(file.name);
  const extension = displayName.split(".").at(-1)?.toLowerCase() ?? "";
  const expectedMime = MIME_BY_EXTENSION[extension];
  if (!displayName || !expectedMime || file.type.toLowerCase() !== expectedMime) throw new ValidationError("Tipo ou extensão de arquivo não permitidos");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasExpectedSignature(extension, bytes)) throw new ValidationError("A assinatura do arquivo não corresponde ao tipo declarado");
  return { originalName: displayName, displayName, mimeType: expectedMime, extension, bytes, checksumSha256: hex(await crypto.subtle.digest("SHA-256", bytes)) };
}

export class FileService {
  constructor(private readonly repository: FileMetadataRepositoryPort, private readonly storage: FileStoragePort, private readonly events?:EventPublisherPort) {}

  async upload(userId: string, contextType: FileContextType, contextId: string, file: File, correlationId: string) {
    if (!(["project", "conversation", "group"] as string[]).includes(contextType) || !contextId) throw new ValidationError("Contexto de arquivo inválido");
    await this.repository.authorizeContext(userId, contextType, contextId);
    const upload = await validateFile(file);
    const now = new Date();
    const storageKey = `files/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${upload.extension}`;
    await this.storage.put(storageKey, upload);
    try {
      const created=await this.repository.create(userId, contextType, contextId, upload, this.storage.provider, storageKey, correlationId);
      await this.events?.publish(event({id:`FileShared:${created.id}`,type:"FileShared",aggregateId:created.id,actorUserId:userId,correlationId,contextType,contextId}));
      return created;
    } catch (error) {
      await this.storage.delete(storageKey).catch(() => undefined);
      throw error;
    }
  }

  list = (userId: string, contextType?: FileContextType, contextId?: string) => this.repository.list(userId, contextType, contextId);

  async metadata(fileId: string, userId: string) {
    const file = await this.repository.findAuthorized(fileId,userId);
    if (!file) throw new NotFoundError("File");
    return file;
  }

  async download(fileId: string, userId: string, correlationId: string) {
    const file = await this.repository.findAuthorized(fileId, userId);
    if (!file) throw new NotFoundError("File");
    const object = await this.storage.get(file.storageKey);
    if (!object) throw new NotFoundError("File content");
    await this.repository.recordDownload(fileId, userId, correlationId);
    return { file, object };
  }

  async remove(fileId: string, userId: string, correlationId: string) {
    const file = await this.repository.softDelete(fileId, userId, correlationId);
    await this.events?.publish(event({id:`FileRemoved:${correlationId}`,type:"FileRemoved",aggregateId:fileId,actorUserId:userId,correlationId,contextType:file.contextType,contextId:file.contextId}));
    await this.storage.delete(file.storageKey);
    return { id: file.id, deleted: true as const };
  }
}
