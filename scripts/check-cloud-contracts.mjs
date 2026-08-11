import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [service,repository,policy,integrity,provider,directDownload,schema,historyRoute,syncService,syncRepository,syncDomain,migration,authorization,authorizationRepository,accessMigration,cloudRateLimit,accessRoute]=await Promise.all([
  readFile("app/modules/cloud/application/cloud-service.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/d1-cloud-repository.ts","utf8"),
  readFile("app/modules/cloud/application/upload-policy.ts","utf8"),
  readFile("app/core/security/request-integrity.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/r2-object-storage.ts","utf8"),
  readFile("app/api/v1/cloud/files/[fileId]/content/route.ts","utf8"),
  readFile("db/schema.ts","utf8"),
  readFile("app/api/v1/cloud/files/[fileId]/versions/route.ts","utf8"),
  readFile("app/modules/cloud/application/sync-service.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/d1-sync-repository.ts","utf8"),
  readFile("app/modules/cloud/domain/sync.ts","utf8"),
  readFile("drizzle/0018_lame_havok.sql","utf8"),
  readFile("app/modules/cloud/application/authorization-service.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/d1-authorization-repository.ts","utf8"),
  readFile("drizzle/0019_lowly_greymalkin.sql","utf8"),
  readFile("app/modules/cloud/api/rate-limit.ts","utf8"),
  readFile("app/api/v1/cloud/access/route.ts","utf8"),
]);

assert.match(policy,/MAX_FILE_BYTES=20\*1024\*1024/,"validated file limit must remain 20 MiB inside the 21 MiB multipart envelope");
assert.match(integrity,/MAX_UPLOAD_BODY_BYTES = 21 \* 1024 \* 1024/,"HTTP upload envelope must remain 21 MiB");
assert.ok(service.includes("storage.delete(key).catch")&&repository.includes("used_bytes=MAX(0,used_bytes-?)"),"provider and quota compensation must remain explicit");
assert.ok(repository.includes("IDEMPOTENCY_CONFLICT")&&repository.includes("cloud_sync_operations")&&service.includes("claimUpload"),"uploads must preserve idempotency");
assert.ok(repository.includes("cloud.file.downloaded")&&service.includes("recordDownloadAccess"),"Cloud downloads must be audited");
assert.ok(provider.includes("bucket.head")&&provider.includes("customMetadata?.checksumSha256"),"provider integrity stat must expose size and checksum");
assert.ok(provider.includes("CLOUD_PROVIDER_UNAVAILABLE")&&provider.includes("temporarily unavailable")&&!provider.includes("storageKey"),"provider failures must be controlled without exposing physical keys");
assert.ok(service.includes("Stored object failed post-upload integrity verification")&&service.includes("persisted.checksumSha256"),"uploads must verify provider size and checksum before metadata commit");
assert.ok(directDownload.includes('"cache-control":"private, no-store"')&&directDownload.includes('"x-content-type-options":"nosniff"'),"direct downloads must remain private and hardened");
assert.ok(/MAX_CLOUD_FOLDER_DEPTH\s*=\s*12/.test(service)&&repository.includes("CLOUD_FOLDER_CYCLE")&&repository.includes("WITH RECURSIVE"),"logical hierarchy must preserve bounded depth and cycle protection");
assert.ok(repository.includes("cloud.file.copied")&&repository.includes('copyMode:"logical"'),"same-space copies must remain logical and audited");
assert.ok(repository.includes("json_each(lf.metadata_json,'$.tags')")&&repository.includes("breadcrumb"),"catalog metadata filters and logical breadcrumbs must remain available");
assert.ok(schema.includes("currentRevisionId")&&schema.includes("contentVersionNumber")&&schema.includes("revisionId"),"logical files must point to a technical current revision independent from friendly numbering");
assert.ok(repository.includes("FileVersionCreated")&&repository.includes("FileVersionRestored")&&repository.includes("CurrentVersionChanged")&&repository.includes("FileVersionConflict"),"version lifecycle domain events must remain explicit");
assert.ok(repository.includes("INSERT INTO cloud_file_versions")&&repository.includes("current_revision_id=?")&&repository.includes("this.db.batch"),"version append must atomically guard the current revision");
assert.ok(service.includes("CLOUD_REDUNDANT_VERSION")&&service.includes("cloud-version:${fileId}")&&historyRoute.includes("idempotency-key"),"version uploads must define redundancy and idempotency semantics");
assert.ok(repository.includes("LIMIT ? OFFSET ?")&&repository.includes("cloud.file.version.downloaded"),"history must remain paginated and historical downloads audited");
assert.ok(syncDomain.includes('"UNKNOWN","SYNCED","LOCAL_CHANGED","REMOTE_CHANGED","UPLOADING","DOWNLOADING","CONFLICT","FAILED","RETRYING","DELETED"')&&syncDomain.includes("retryPolicy"),"sync state machine and classified retry policy must remain explicit");
assert.ok(syncRepository.includes("cloud_sync_cursors")&&syncRepository.includes("cloud_space_id=? AND user_id=? AND client_id=?")&&syncRepository.includes("sequence>?")&&syncRepository.includes("ORDER BY sequence ASC LIMIT ?"),"incremental cursors must remain opaque, scoped and ordered");
assert.ok(syncService.includes("REVISION_CONFLICT")&&syncService.includes("CLOUD_CHECKSUM_MISMATCH")&&syncService.includes("cloud.uploadVersion"),"sync content must use revision concurrency, checksum validation and the canonical version service");
assert.ok(migration.includes("trg_cloud_change_feed_insert")&&migration.includes("trg_cloud_change_feed_update")&&schema.includes("cloudSyncConflicts")&&schema.includes("cloudSyncStates"),"change feed, conflicts and per-client state must remain persistent");
assert.ok(service.includes("orphan_metadata")&&service.includes("stuck_sync_state")&&/repairApplied:\s*false/.test(service),"reconciliation must signal orphans and stuck states without automatic repair");
assert.ok(authorization.includes('reason: "owner"')&&authorization.includes('"explicit_deny"')&&authorization.includes('"MANAGE_ACCESS"'),"authorization decisions must remain centralized, deny-aware and least-privilege");
assert.ok(authorizationRepository.includes("group_memberships")&&authorizationRepository.includes("WITH RECURSIVE ancestors")&&authorizationRepository.includes("revoked_at IS NULL"),"user/group grants, inheritance and immediate revocation must remain dynamic");
assert.ok(service.includes('"VIEW_HISTORY"')&&service.includes('"CREATE_VERSION"')&&service.includes('"RESTORE"')&&service.includes('"DOWNLOAD"'),"version and download operations must check separate capabilities");
assert.ok(accessMigration.includes("effect")&&accessMigration.includes("inherit")&&accessMigration.includes("revoked_by_user_id")&&schema.includes("idx_cloud_shares_creator_active"),"ACL schema and indexes must remain versioned");
assert.ok(cloudRateLimit.includes("cloud.access.mutation")&&cloudRateLimit.includes("cloud.access.read")&&cloudRateLimit.includes("cloud.download")&&cloudRateLimit.includes("cloud.version.content")&&cloudRateLimit.includes("cloud.integrity")&&accessRoute.includes("limitCloudAccess"),"access, download, version content and reconciliation must remain rate-limited");
console.log("Cloud contracts: storage, versions, sync, authorization precedence, inherited grants, group access, revocation, audit and private download OK");
