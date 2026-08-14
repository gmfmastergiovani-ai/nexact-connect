import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const [migration, repository, service, ports, route] = await Promise.all([
  readFile("drizzle/0031_technical_collaboration.sql", "utf8"),
  readFile(
    "app/modules/technical-context/infrastructure/d1-technical-context-repository.ts",
    "utf8",
  ),
  readFile(
    "app/modules/technical-context/application/technical-context-service.ts",
    "utf8",
  ),
  readFile("app/modules/technical-context/application/ports.ts", "utf8"),
  readFile("app/api/v1/technical-items/[itemId]/responses/route.ts", "utf8"),
]);

assert.match(ports, /createResponse\([\s\S]*expectedItemVersion/);
assert.match(ports, /updateResponse\([\s\S]*expectedVersion/);
assert.match(ports, /addItemAttachment\([\s\S]*fileId/);
assert.match(
  service.replace(/\s+/g, ""),
  /keys\(raw,\["body","mentionUserIds","attachmentFileIds","presentedFileVersionId","expectedItemVersion",?\]\)/,
);
assert.match(
  service.replace(/\s+/g, ""),
  /keys\(raw,\["body","expectedVersion"\]\)/,
);
assert.doesNotMatch(
  service,
  /keys\(raw,[^\n]*(?:authorId|createdBy|workspaceId|projectId)/,
);
assert.match(repository, /IDEMPOTENCY_CONFLICT/);
assert.match(repository, /TECHNICAL_RESPONSE_VERSION_CONFLICT/);
assert.match(repository, /author_user_id=\? AND version=\?/);
assert.match(repository, /cs\.scope_type='project' AND cs\.scope_id=\?/);
assert.match(repository, /technical_response_id IS NULL AND file_id=\?/);
assert.match(repository, /Mentioned user must have active Project access/);
assert.match(repository, /technical_response\.created/);
assert.match(repository, /TechnicalResponseCreated/);
assert.match(repository, /TechnicalResponseUpdated/);
assert.match(repository, /technical_item_history/);
assert.match(route, /idempotency-key/);
assert.match(
  repository,
  /status=CASE WHEN type IN \('issue','request','review'\) AND status='in_progress' THEN 'answered'/,
);

const db = new DatabaseSync(":memory:");
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY);
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY);
CREATE TABLE projects(id TEXT PRIMARY KEY);
CREATE TABLE logical_files(id TEXT PRIMARY KEY);
CREATE TABLE technical_items(id TEXT PRIMARY KEY);
INSERT INTO user_profiles VALUES ('alice'),('bob'),('outsider');
INSERT INTO workspace_contexts VALUES ('workspace-a'),('workspace-b');
INSERT INTO projects VALUES ('project-a'),('project-b');
INSERT INTO logical_files VALUES ('file-a'),('file-b');
INSERT INTO technical_items VALUES ('item-a');`);
for (const statement of migration
  .split("--> statement-breakpoint")
  .map((value) => value.trim())
  .filter(Boolean))
  db.exec(statement);

const insertResponse = db.prepare(
  "INSERT INTO technical_responses(id,technical_item_id,project_id,author_user_id,body,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
);
insertResponse.run(
  "response-a",
  "item-a",
  "project-a",
  "alice",
  "Resposta normal",
  "retry-key",
  "2026-01-01",
  "2026-01-01",
);
assert.equal(
  db
    .prepare(
      "SELECT author_user_id authorId,version,edited_at editedAt FROM technical_responses WHERE id='response-a'",
    )
    .get().authorId,
  "alice",
  "authorship is server-owned and immutable by the update statement",
);
assert.throws(
  () =>
    insertResponse.run(
      "response-retry",
      "item-a",
      "project-a",
      "alice",
      "Resposta normal",
      "retry-key",
      "2026-01-01",
      "2026-01-01",
    ),
  /UNIQUE/,
  "concurrent retries are deduplicated by SQLite",
);

const update = db.prepare(
  "UPDATE technical_responses SET body=?,version=version+1,edited_at=?,updated_at=? WHERE id=? AND author_user_id=? AND version=?",
);
assert.equal(
  update.run(
    "Resposta editada",
    "2026-01-02",
    "2026-01-02",
    "response-a",
    "alice",
    1,
  ).changes,
  1,
);
assert.equal(
  db
    .prepare(
      "SELECT body,version,edited_at editedAt,author_user_id authorId FROM technical_responses WHERE id='response-a'",
    )
    .get().authorId,
  "alice",
);
assert.equal(
  update.run("Spoof", "2026-01-03", "2026-01-03", "response-a", "bob", 2)
    .changes,
  0,
  "another actor cannot edit the response",
);
assert.equal(
  update.run("Stale", "2026-01-03", "2026-01-03", "response-a", "alice", 1)
    .changes,
  0,
  "stale update is rejected",
);
const winners = [
  update.run("Winner A", "2026-01-04", "2026-01-04", "response-a", "alice", 2)
    .changes,
  update.run("Winner B", "2026-01-04", "2026-01-04", "response-a", "alice", 2)
    .changes,
];
assert.deepEqual(winners.sort(), [0, 1], "only one concurrent revision wins");

db.prepare(
  "INSERT INTO technical_mentions(id,technical_item_id,technical_response_id,mentioned_user_id,mentioned_by_user_id) VALUES (?,?,?,?,?)",
).run("mention-a", "item-a", "response-a", "bob", "alice");
db.prepare(
  "INSERT INTO technical_attachments(id,technical_item_id,technical_response_id,file_id,attached_by_user_id) VALUES (?,?,?,?,?)",
).run("attachment-a", "item-a", "response-a", "file-a", "alice");
assert.equal(
  db
    .prepare(
      "SELECT COUNT(*) count FROM technical_mentions WHERE technical_response_id='response-a'",
    )
    .get().count,
  1,
);
assert.equal(
  db
    .prepare(
      "SELECT COUNT(*) count FROM technical_attachments WHERE technical_response_id='response-a'",
    )
    .get().count,
  1,
);
assert.throws(
  () =>
    db.exec(
      "BEGIN; INSERT INTO technical_responses(id,technical_item_id,project_id,author_user_id,body,created_at,updated_at) VALUES ('rollback','item-a','project-a','alice','Rollback','2026','2026'); INSERT INTO technical_attachments(id,technical_item_id,technical_response_id,file_id,attached_by_user_id) VALUES ('bad','item-a','rollback','missing','alice'); COMMIT;",
    ),
  /FOREIGN KEY/,
);
try {
  db.exec("ROLLBACK");
} catch {}
assert.equal(
  db
    .prepare(
      "SELECT COUNT(*) count FROM technical_responses WHERE id='rollback'",
    )
    .get().count,
  0,
  "intermediate failure leaves no partial response",
);
db.close();

console.log(
  "NEX-CON-31 response contracts: authorship, idempotency, optimistic concurrency, mentions, attachments, audit/event hooks and atomic rollback OK",
);
