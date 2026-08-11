import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [service,repository,policy,integrity,provider,directDownload,schema,historyRoute]=await Promise.all([
  readFile("app/modules/cloud/application/cloud-service.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/d1-cloud-repository.ts","utf8"),
  readFile("app/modules/cloud/application/upload-policy.ts","utf8"),
  readFile("app/core/security/request-integrity.ts","utf8"),
  readFile("app/modules/cloud/infrastructure/r2-object-storage.ts","utf8"),
  readFile("app/api/v1/cloud/files/[fileId]/content/route.ts","utf8"),
  readFile("db/schema.ts","utf8"),
  readFile("app/api/v1/cloud/files/[fileId]/versions/route.ts","utf8"),
]);

assert.match(policy,/MAX_FILE_BYTES=20\*1024\*1024/,"validated file limit must remain 20 MiB inside the 21 MiB multipart envelope");
assert.match(integrity,/MAX_UPLOAD_BODY_BYTES = 21 \* 1024 \* 1024/,"HTTP upload envelope must remain 21 MiB");
assert.ok(service.includes("storage.delete(key).catch")&&repository.includes("used_bytes=MAX(0,used_bytes-?)"),"provider and quota compensation must remain explicit");
assert.ok(repository.includes("IDEMPOTENCY_CONFLICT")&&repository.includes("cloud_sync_operations")&&service.includes("claimUpload"),"uploads must preserve idempotency");
assert.ok(repository.includes("cloud.file.downloaded")&&service.includes("recordDownloadAccess"),"Cloud downloads must be audited");
assert.ok(provider.includes("bucket.head")&&provider.includes("customMetadata?.checksumSha256"),"provider integrity stat must expose size and checksum");
assert.ok(directDownload.includes('"cache-control":"private, no-store"')&&directDownload.includes('"x-content-type-options":"nosniff"'),"direct downloads must remain private and hardened");
assert.ok(service.includes("MAX_CLOUD_FOLDER_DEPTH=12")&&repository.includes("CLOUD_FOLDER_CYCLE")&&repository.includes("WITH RECURSIVE"),"logical hierarchy must preserve bounded depth and cycle protection");
assert.ok(repository.includes("cloud.file.copied")&&repository.includes('copyMode:"logical"'),"same-space copies must remain logical and audited");
assert.ok(repository.includes("json_each(lf.metadata_json,'$.tags')")&&repository.includes("breadcrumb"),"catalog metadata filters and logical breadcrumbs must remain available");
assert.ok(schema.includes("currentRevisionId")&&schema.includes("contentVersionNumber")&&schema.includes("revisionId"),"logical files must point to a technical current revision independent from friendly numbering");
assert.ok(repository.includes("FileVersionCreated")&&repository.includes("FileVersionRestored")&&repository.includes("CurrentVersionChanged")&&repository.includes("FileVersionConflict"),"version lifecycle domain events must remain explicit");
assert.ok(repository.includes("INSERT INTO cloud_file_versions")&&repository.includes("current_revision_id=?")&&repository.includes("this.db.batch"),"version append must atomically guard the current revision");
assert.ok(service.includes("CLOUD_REDUNDANT_VERSION")&&service.includes("cloud-version:${fileId}")&&historyRoute.includes("idempotency-key"),"version uploads must define redundancy and idempotency semantics");
assert.ok(repository.includes("LIMIT ? OFFSET ?")&&repository.includes("cloud.file.version.downloaded"),"history must remain paginated and historical downloads audited");
console.log("Cloud contracts: limits, compensation, idempotency, hierarchy, immutable revisions, optimistic concurrency, history, integrity, audit and private download OK");
