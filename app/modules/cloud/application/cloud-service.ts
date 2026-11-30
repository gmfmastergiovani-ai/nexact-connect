import { AppError, NotFoundError } from "@/app/core/http/errors";
import type { CloudMetadata, CloudSpace, CloudUpload, CloudVersionOrigin } from "../domain/cloud";
import type { CloudCapability, CloudResourceType } from "../domain/authorization";
import type { CatalogQuery, CloudRepository, ObjectStorageProvider } from "./ports";
import type { GrantMutationInput } from "./authorization-ports";
import { CloudAuthorizationService } from "./authorization-service";
import { normalizeCloudName, validateCloudFile } from "./upload-policy";

export const MAX_CLOUD_FOLDER_DEPTH = 12;
const text = (value: unknown, max: number) => typeof value === "string" ? value.normalize("NFKC").trim().slice(0, max) : undefined;
const cleanMetadata = (value: unknown): CloudMetadata => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const classification = ["public", "internal", "confidential", "restricted"].includes(String(input.classification))
    ? input.classification as CloudMetadata["classification"] : undefined;
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.map(tag => text(tag, 40)).filter((tag): tag is string => Boolean(tag)))].slice(0, 12)
    : undefined;
  return { category:text(input.category,80), discipline:text(input.discipline,80), tags, description:text(input.description,500), origin:text(input.origin,80), product:text(input.product,80), projectId:text(input.projectId,80), workspaceId:text(input.workspaceId,80), classification };
};
const versionOrigin = (value: unknown): CloudVersionOrigin => ["web", "connect", "api", "nexactcad", "mobile", "automation"].includes(String(value)) ? value as CloudVersionOrigin : "web";
const versionComment = (value: unknown) => text(value, 500) ?? null;

export class CloudService {
  constructor(
    private readonly repository: CloudRepository,
    private readonly storage: ObjectStorageProvider,
    private readonly defaultQuotaBytes: number,
    readonly authorization: CloudAuthorizationService,
  ) {}

  usage = (userId: string) => this.repository.ensurePersonalSpace(userId, this.defaultQuotaBytes);
  authorize = (userId: string, resourceType: CloudResourceType, resourceId: string, capability: CloudCapability) => this.authorization.require(userId, resourceType, resourceId, capability);

  private async space(spaceId: string) {
    const space = await this.repository.findSpace(spaceId);
    if (!space) throw new NotFoundError("Cloud space");
    return space;
  }

  private async storeInSpace(space: CloudSpace, userId: string, upload: CloudUpload, correlationId: string) {
    if (space.usedBytes + upload.bytes.byteLength > space.quotaBytes) throw new AppError("CLOUD_QUOTA_EXCEEDED", "Cloud quota exceeded", 409, { quotaBytes: space.quotaBytes, usedBytes: space.usedBytes });
    const key = `cloud/${space.id}/${crypto.randomUUID()}.${upload.extension}`;
    await this.storage.put(key, upload);
    const persisted = await this.storage.stat(key);
    if (!persisted || persisted.size !== upload.bytes.byteLength || (persisted.checksumSha256 && persisted.checksumSha256 !== upload.checksumSha256)) {
      await this.storage.delete(key).catch(() => undefined);
      throw new AppError("CLOUD_CHECKSUM_MISMATCH", "Stored object failed post-upload integrity verification", 409);
    }
    try { return await this.repository.registerObject(space, userId, upload, this.storage.provider, key, correlationId); }
    catch (error) { await this.storage.delete(key).catch(() => undefined); throw error; }
  }

  async store(userId: string, upload: CloudUpload, correlationId: string) {
    return this.storeInSpace(await this.usage(userId), userId, upload, correlationId);
  }

  async get(objectId: string) {
    const object = await this.repository.findObject(objectId);
    if (!object) throw new NotFoundError("Cloud object");
    const stored = await this.storage.get(object.storageKey);
    if (!stored || stored.size !== object.sizeBytes) throw new AppError("CLOUD_INTEGRITY_ERROR", "Cloud object content is unavailable or inconsistent", 409);
    return { object, stored };
  }

  async remove(objectId: string, userId: string, correlationId: string) {
    const object = await this.repository.findObject(objectId);
    if (!object) return;
    await this.storage.delete(object.storageKey);
    await this.repository.releaseObject(objectId, userId, correlationId);
  }

  async list(userId: string, input: CatalogQuery) {
    const personal = await this.usage(userId);
    const context = input.folderId ? await this.authorize(userId, "folder", input.folderId, "READ") : null;
    const space = context ? await this.space(context.cloudSpaceId) : personal;
    const limit = Math.min(100, Math.max(1, input.limit ?? 50));
    const query = { ...input, limit };
    if (input.folderId && !(await this.repository.findFolder(space.id, input.folderId, Boolean(input.trashed)))) throw new NotFoundError("Cloud folder");
    const [foldersPage, filesPage, path] = await Promise.all([
      this.repository.listFolders(space.id, query), this.repository.listFiles(space.id, query), this.repository.breadcrumb(space.id, input.folderId ?? null),
    ]);
    const visible = context && context.ownerUserId !== userId
      ? await this.authorization.filterReadableChildren(userId, [
        ...foldersPage.items.map(item => ({ ...item, resourceType: "folder" as const })),
        ...filesPage.items.map(item => ({ ...item, resourceType: "file" as const })),
      ])
      : null;
    const folders = visible ? visible.filter(item => item.resourceType === "folder") : foldersPage.items;
    const files = visible ? visible.filter(item => item.resourceType === "file") : filesPage.items;
    const breadcrumb = context && context.ownerUserId !== userId
      ? path.slice(-1)
      : path;
    return { space, breadcrumb, folders, files, page: { folderCursor: foldersPage.nextCursor, fileCursor: filesPage.nextCursor, limit } };
  }

  async upload(userId: string, file: File, folderId: string | null, correlationId: string, idempotencyKey?: string | null, trusted?: { origin?:CloudVersionOrigin; metadata?:CloudMetadata }) {
    const upload = await validateCloudFile(file);
    const context = folderId ? await this.authorize(userId, "folder", folderId, "UPLOAD") : null;
    const space = context ? await this.space(context.cloudSpaceId) : await this.usage(userId);
    const clientId = "cloud-direct";
    if (idempotencyKey) {
      const claim = await this.claimUploadInSpace(space.id, userId, clientId, idempotencyKey, upload.checksumSha256, correlationId);
      if (claim.fileId) {
        const replay = await this.repository.findFile(space.id, claim.fileId);
        if (replay) return replay;
        throw new AppError("IDEMPOTENCY_CONFLICT", "Previous upload result is unavailable", 409);
      }
    }
    let object: Awaited<ReturnType<CloudService["store"]>> | null = null;
    try {
      object = await this.storeInSpace(space, userId, upload, correlationId);
      const created = await this.repository.createLogicalFile(space.id, userId, object, upload, folderId, correlationId, trusted);
      if (idempotencyKey) await this.repository.completeUpload(space.id, userId, clientId, idempotencyKey, created.id, correlationId);
      return created;
    } catch (error) {
      if (object) await this.remove(object.id, userId, correlationId).catch(() => undefined);
      if (idempotencyKey) await this.repository.failUpload(space.id, userId, clientId, idempotencyKey, error instanceof AppError ? error.code : "INTERNAL_ERROR", correlationId);
      throw error;
    }
  }

  async createFolder(userId: string, input: { name:string; parentFolderId?:string|null; description?:string|null; folderType?:string; metadata?:unknown }, correlationId: string) {
    const name = normalizeCloudName(input.name), description = input.description === null ? null : text(input.description, 500) ?? null, folderType = text(input.folderType, 40) ?? "standard";
    if (!name) throw new AppError("VALIDATION_ERROR", "Folder name is required", 400);
    const context = input.parentFolderId ? await this.authorize(userId, "folder", input.parentFolderId, "CREATE") : null;
    const space = context ? await this.space(context.cloudSpaceId) : await this.usage(userId);
    const depth = await this.repository.folderDepth(space.id, input.parentFolderId ?? null);
    if (depth >= MAX_CLOUD_FOLDER_DEPTH) throw new AppError("CLOUD_FOLDER_DEPTH_EXCEEDED", `Folder depth cannot exceed ${MAX_CLOUD_FOLDER_DEPTH}`, 409, { maxDepth: MAX_CLOUD_FOLDER_DEPTH });
    return this.repository.createFolder(space.id, userId, input.parentFolderId ?? null, { name, description, folderType, metadata: cleanMetadata(input.metadata) }, correlationId);
  }

  async folder(userId: string, folderId: string) {
    const context = await this.authorize(userId, "folder", folderId, "READ");
    const folder = await this.repository.findFolder(context.cloudSpaceId, folderId, true);
    if (!folder) throw new NotFoundError("Cloud folder");
    return { folder, breadcrumb: await this.repository.breadcrumb(context.cloudSpaceId, folderId) };
  }

  async updateFolder(userId: string, folderId: string, input: { name?:string; description?:string|null; parentFolderId?:string|null; metadata?:unknown; expectedVersion?:number; action?:"trash"|"restore" }, correlationId: string) {
    const capability: CloudCapability = input.action ? (input.action === "restore" ? "RESTORE" : "DELETE") : input.parentFolderId !== undefined ? "MOVE" : input.name !== undefined ? "RENAME" : "UPDATE";
    const context = await this.authorize(userId, "folder", folderId, capability);
    const { metadata: rawMetadata, ...mutation } = input;
    const name = input.name === undefined ? undefined : normalizeCloudName(input.name);
    if (input.name !== undefined && !name) throw new AppError("VALIDATION_ERROR", "Folder name is required", 400);
    if (input.parentFolderId !== undefined && input.parentFolderId !== null) {
      const target = await this.authorize(userId, "folder", input.parentFolderId, "CREATE");
      if (target.cloudSpaceId !== context.cloudSpaceId) throw new AppError("CROSS_TENANT_MOVE_DENIED", "Resources cannot be moved across Cloud spaces", 409);
      const [parentDepth, height] = await Promise.all([this.repository.folderDepth(context.cloudSpaceId, input.parentFolderId), this.repository.folderSubtreeHeight(context.cloudSpaceId, folderId)]);
      if (parentDepth + height > MAX_CLOUD_FOLDER_DEPTH) throw new AppError("CLOUD_FOLDER_DEPTH_EXCEEDED", `Folder depth cannot exceed ${MAX_CLOUD_FOLDER_DEPTH}`, 409, { maxDepth: MAX_CLOUD_FOLDER_DEPTH });
    }
    return this.repository.updateFolder(context.cloudSpaceId, userId, folderId, { ...mutation, ...(name !== undefined ? { name } : {}), ...(rawMetadata !== undefined ? { metadata: cleanMetadata(rawMetadata) } : {}) }, correlationId);
  }

  async updateFile(userId: string, fileId: string, input: { name?:string; folderId?:string|null; metadata?:unknown; expectedVersion?:number; action?:"trash"|"restore" }, correlationId: string) {
    const capability: CloudCapability = input.action ? (input.action === "restore" ? "RESTORE" : "DELETE") : input.folderId !== undefined ? "MOVE" : input.name !== undefined ? "RENAME" : "UPDATE";
    const context = await this.authorize(userId, "file", fileId, capability);
    if (input.folderId) {
      const target = await this.authorize(userId, "folder", input.folderId, "CREATE");
      if (target.cloudSpaceId !== context.cloudSpaceId) throw new AppError("CROSS_TENANT_MOVE_DENIED", "Resources cannot be moved across Cloud spaces", 409);
    }
    const { metadata: rawMetadata, ...mutation } = input;
    const name = input.name === undefined ? undefined : normalizeCloudName(input.name);
    if (input.name !== undefined && !name) throw new AppError("VALIDATION_ERROR", "File name is required", 400);
    return this.repository.updateLogicalFile(context.cloudSpaceId, userId, fileId, { ...mutation, ...(name !== undefined ? { name } : {}), ...(rawMetadata !== undefined ? { metadata: cleanMetadata(rawMetadata) } : {}) }, correlationId);
  }

  async file(userId: string, fileId: string) {
    const context = await this.authorize(userId, "file", fileId, "READ");
    const file = await this.repository.findFile(context.cloudSpaceId, fileId);
    if (!file || file.status !== "active") throw new NotFoundError("Cloud file");
    return file;
  }

  async copyFile(userId: string, fileId: string, input: { folderId?:string|null; name?:string }, correlationId: string) {
    const context = await this.authorize(userId, "file", fileId, "READ");
    const personal = await this.usage(userId);
    if (context.cloudSpaceId !== personal.id) throw new AppError("CLOUD_COPY_SCOPE_UNSUPPORTED", "Shared resources must be downloaded before copying to another space", 409);
    if (input.folderId) await this.authorize(userId, "folder", input.folderId, "CREATE");
    const name = input.name === undefined ? undefined : normalizeCloudName(input.name);
    if (input.name !== undefined && !name) throw new AppError("VALIDATION_ERROR", "File name is required", 400);
    return this.repository.copyLogicalFile(personal.id, userId, fileId, input.folderId ?? null, name, correlationId);
  }

  async download(userId: string, fileId: string, correlationId: string) {
    const context = await this.authorize(userId, "file", fileId, "DOWNLOAD");
    const file = await this.repository.findFile(context.cloudSpaceId, fileId);
    if (!file || file.status !== "active") throw new NotFoundError("Cloud file");
    const { stored } = await this.get(file.currentObjectId);
    await this.repository.recordDownloadAccess(userId, file.id, correlationId, context.ownerUserId !== userId);
    return { file, stored };
  }

  async versions(userId: string, fileId: string, input: { limit?:number; cursor?:string|null } = {}) {
    if (input.limit !== undefined && (!Number.isInteger(input.limit) || input.limit < 1 || input.limit > 100)) throw new AppError("VALIDATION_ERROR", "limit must be an integer between 1 and 100", 400);
    const context = await this.authorize(userId, "file", fileId, "VIEW_HISTORY");
    return this.repository.listVersions(context.cloudSpaceId, fileId, input.limit ?? 25, input.cursor);
  }

  async version(userId: string, fileId: string, versionId: string) {
    const context = await this.authorize(userId, "file", fileId, "VIEW_HISTORY");
    const version = await this.repository.findVersion(context.cloudSpaceId, fileId, versionId);
    if (!version) throw new NotFoundError("Cloud file version");
    return version;
  }

  async downloadVersion(userId: string, fileId: string, versionId: string, correlationId: string) {
    const context = await this.authorize(userId, "file", fileId, "VIEW_HISTORY");
    await this.authorize(userId, "file", fileId, "DOWNLOAD");
    const file = await this.repository.findFile(context.cloudSpaceId, fileId), version = await this.repository.findVersion(context.cloudSpaceId, fileId, versionId);
    if (!file || !version) throw new NotFoundError("Cloud file version");
    const { object, stored } = await this.get(version.objectId);
    if (object.cloudSpaceId !== context.cloudSpaceId || object.sizeBytes !== version.sizeBytes || object.checksumSha256 !== version.checksumSha256 || stored.size !== version.sizeBytes) throw new AppError("CLOUD_INTEGRITY_ERROR", "Historical version is inconsistent", 409);
    await this.repository.recordVersionDownload(userId, fileId, versionId, correlationId);
    return { file, version, stored };
  }

  async uploadVersion(userId: string, fileId: string, file: File, expectedRevision: string, comment: unknown, origin: unknown, correlationId: string, idempotencyKey?: string | null) {
    if (!expectedRevision?.trim()) throw new AppError("VALIDATION_ERROR", "expectedRevision is required", 400);
    const context = await this.authorize(userId, "file", fileId, "CREATE_VERSION");
    const upload = await validateCloudFile(file), space = await this.space(context.cloudSpaceId), current = await this.repository.findFile(space.id, fileId), clientId = `cloud-version:${fileId}`, key = idempotencyKey?.trim() || null;
    if (!current || current.status !== "active") throw new NotFoundError("Cloud file");
    if (key) {
      const claim = await this.claimUploadInSpace(space.id, userId, clientId, key, upload.checksumSha256, correlationId);
      if (claim.fileId) {
        const replay = await this.repository.findFile(space.id, claim.fileId);
        if (replay?.id === fileId) {
          const version = await this.repository.findVersion(space.id, fileId, replay.currentVersionId!);
          if (version) return { file: replay, version, replayed: true };
        }
        throw new AppError("IDEMPOTENCY_CONFLICT", "Previous version result is unavailable", 409);
      }
    }
    if (current.currentRevisionId !== expectedRevision) {
      await this.repository.recordVersionConflict(space.id, userId, fileId, expectedRevision, current.currentRevisionId, correlationId);
      if (key) await this.repository.failUpload(space.id, userId, clientId, key, "CLOUD_VERSION_CONFLICT", correlationId);
      throw new AppError("CLOUD_VERSION_CONFLICT", "The file was updated after it was loaded", 409, { currentRevisionId: current.currentRevisionId, currentVersionId: current.currentVersionId, contentVersionNumber: current.contentVersionNumber });
    }
    if (current.checksumSha256 === upload.checksumSha256) {
      if (key) await this.repository.failUpload(space.id, userId, clientId, key, "CLOUD_REDUNDANT_VERSION", correlationId);
      throw new AppError("CLOUD_REDUNDANT_VERSION", "The uploaded content is identical to the current version", 409, { currentRevisionId: current.currentRevisionId });
    }
    let object: Awaited<ReturnType<CloudService["store"]>> | null = null;
    try {
      object = await this.storeInSpace(space, userId, upload, correlationId);
      const result = await this.repository.appendVersion(space.id, userId, fileId, object, expectedRevision, versionComment(comment), versionOrigin(origin), correlationId);
      if (key) await this.repository.completeUpload(space.id, userId, clientId, key, fileId, correlationId);
      return { ...result, replayed: false };
    } catch (error) {
      if (object) await this.remove(object.id, userId, correlationId).catch(() => undefined);
      if (key) await this.repository.failUpload(space.id, userId, clientId, key, error instanceof AppError ? error.code : "INTERNAL_ERROR", correlationId);
      throw error;
    }
  }

  async restoreVersion(userId: string, fileId: string, versionId: string, expectedRevision: string, comment: unknown, origin: unknown, correlationId: string) {
    if (!expectedRevision?.trim()) throw new AppError("VALIDATION_ERROR", "expectedRevision is required", 400);
    const context = await this.authorize(userId, "file", fileId, "RESTORE");
    return this.repository.restoreVersion(context.cloudSpaceId, userId, fileId, versionId, expectedRevision, versionComment(comment), versionOrigin(origin), correlationId);
  }

  async synchronize(userId: string, input: { clientId:string; idempotencyKey:string; operation:"rename"|"move"|"trash"|"restore"; fileId:string; expectedVersion:number; name?:string; folderId?:string|null }, correlationId: string) {
    if (!input.clientId?.trim() || !input.idempotencyKey?.trim() || !Number.isInteger(input.expectedVersion)) throw new AppError("VALIDATION_ERROR", "clientId, idempotencyKey and expectedVersion are required", 400);
    const capability: CloudCapability = input.operation === "rename" ? "RENAME" : input.operation === "move" ? "MOVE" : input.operation === "trash" ? "DELETE" : "RESTORE";
    const context = await this.authorize(userId, "file", input.fileId, capability);
    return this.repository.synchronizeFile(context.cloudSpaceId, userId, input, correlationId);
  }

  async reconcile(userId: string, correlationId: string) {
    const space = await this.usage(userId), [objects, inventory] = await Promise.all([this.repository.listObjects(space.id), this.repository.reconciliationInventory(space.id)]);
    const details: Array<{ objectId:string; issue:string }> = []; let missing = 0, mismatched = 0;
    for (const object of objects) {
      const stored = await this.storage.stat(object.storageKey);
      if (!stored) { missing++; details.push({ objectId: object.id, issue: "missing_object" }); continue; }
      if (stored.size !== object.sizeBytes || (stored.checksumSha256 && stored.checksumSha256 !== object.checksumSha256)) { mismatched++; details.push({ objectId: object.id, issue: "checksum_or_size_mismatch" }); }
    }
    for (const objectId of inventory.orphanObjectIds) { mismatched++; details.push({ objectId, issue: "orphan_metadata" }); }
    for (const operationId of inventory.stuckOperationIds) { mismatched++; details.push({ objectId: `sync:${operationId}`, issue: "stuck_sync_state" }); }
    const result = { checkedObjects: objects.length, missingObjects: missing, mismatchedObjects: mismatched, details };
    return { ...(await this.repository.recordIntegrity(space.id, userId, result, correlationId)), ...result, orphanObjects: inventory.orphanObjectIds.length, stuckOperations: inventory.stuckOperationIds.length, repairApplied: false };
  }

  grant = (userId: string, input: GrantMutationInput, correlationId: string) => this.authorization.create(userId, input, correlationId);
  access = (userId: string, resourceType: CloudResourceType, resourceId: string) => this.authorization.list(userId, resourceType, resourceId);
  updateGrant = (userId: string, grantId: string, input: Parameters<CloudAuthorizationService["update"]>[2], correlationId: string) => this.authorization.update(userId, grantId, input, correlationId);
  revokeGrant = (userId: string, grantId: string, correlationId: string) => this.authorization.revoke(userId, grantId, correlationId);
  shared = (userId: string, direction: "with_me" | "by_me" = "with_me") => this.authorization.shared(userId, direction);

  async share(userId: string, fileId: string, input: { granteeUserId:string; permission:"view"|"download"|"edit"|"manage"; expiresAt?:string|null }, correlationId: string) {
    const role = input.permission === "manage" ? "manager" : input.permission === "edit" ? "editor" : "viewer";
    return this.grant(userId, { resourceType:"file", resourceId:fileId, principalType:"user", principalId:input.granteeUserId, role, expiresAt:input.expiresAt }, correlationId);
  }
  shares = (userId: string, fileId: string) => this.access(userId, "file", fileId).then(result => result.grants);
  revokeShare = (userId: string, shareId: string, correlationId: string) => this.revokeGrant(userId, shareId, correlationId);

  private async claimUploadInSpace(spaceId: string, userId: string, clientId: string, idempotencyKey: string, checksumSha256: string, correlationId: string) {
    const key = idempotencyKey.trim();
    if (!key || key.length > 128) throw new AppError("VALIDATION_ERROR", "Idempotency-Key must contain 1 to 128 characters", 400);
    return this.repository.beginUpload(spaceId, userId, clientId, key, checksumSha256, correlationId);
  }

  async claimUpload(userId: string, clientId: string, idempotencyKey: string, checksumSha256: string, correlationId: string) {
    const space = await this.usage(userId);
    return this.claimUploadInSpace(space.id, userId, clientId, idempotencyKey, checksumSha256, correlationId);
  }
  async completeClaimedUpload(userId: string, clientId: string, idempotencyKey: string, fileId: string, correlationId: string) { const space = await this.usage(userId); await this.repository.completeUpload(space.id, userId, clientId, idempotencyKey, fileId, correlationId); }
  async failClaimedUpload(userId: string, clientId: string, idempotencyKey: string, errorCode: string, correlationId: string) { const space = await this.usage(userId); await this.repository.failUpload(space.id, userId, clientId, idempotencyKey, errorCode, correlationId); }
}
