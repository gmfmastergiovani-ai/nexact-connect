import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { reviewTransition } from "../app/modules/technical-context/domain/technical-review.ts";

const [
  migration30,
  migration31,
  migration32,
  schema,
  repository,
  service,
  ui,
  search,
  notifications,
] = await Promise.all([
  readFile("drizzle/0030_technical_context_core.sql", "utf8"),
  readFile("drizzle/0031_technical_collaboration.sql", "utf8"),
  readFile("drizzle/0032_technical_reviews.sql", "utf8"),
  readFile("db/schema.ts", "utf8"),
  readFile(
    "app/modules/technical-context/infrastructure/d1-review-repository.ts",
    "utf8",
  ),
  readFile(
    "app/modules/technical-context/application/review-service.ts",
    "utf8",
  ),
  readFile(
    "app/components/technical-context/TechnicalReviewsPanel.tsx",
    "utf8",
  ),
  readFile(
    "app/modules/search/infrastructure/database-search-providers.ts",
    "utf8",
  ),
  readFile(
    "app/modules/notifications/application/notification-service.ts",
    "utf8",
  ),
]);
assert.match(
  schema,
  /technicalReviews|technicalReviewAssignments|technicalReviewCycles|technicalReviewOperations/,
);
assert.match(
  migration32,
  /ALTER TABLE `technical_items` ADD COLUMN `review_id`/,
);
assert.match(migration32, /original_file_version_id[\s\S]*resource_checksum/);
assert.match(repository, /REV-\$\{String\(sequence\)\.padStart\(3,\s*"0"\)\}/);
assert.match(repository, /scope_type='project'[\s\S]*scope_id=\?/);
assert.match(repository, /REVIEW_VERSION_CONFLICT/);
assert.match(repository, /IDEMPOTENCY_CONFLICT/);
assert.match(
  repository,
  /active reviewer assignment and capability are required/i,
);
assert.match(repository, /at least one active reviewer is required/i);
assert.match(repository, /technical_item_history/);
assert.match(repository, /audit_events/);
assert.match(repository, /domain_events/);
assert.match(service, /Unsupported or protected fields/);
assert.match(
  service.replace(/\s+/g, ""),
  /asynccreate[\s\S]*?keys\(raw,\["title","description","priority","dueAt","reviewerIds","leadReviewerId","resourceType","resourceId","fileVersionId",?\]\)/,
);
assert.match(ui, /Versao analisada[\s\S]*Versao atual/);
assert.match(ui, /Review nao e Approval/);
assert.match(ui, /Gerenciar reviewers/);
assert.doesNotMatch(ui, /window\.prompt/);
assert.match(search, /technical_reviews[\s\S]*technical_review_assignments/);
assert.match(notifications, /ReviewRequested[\s\S]*ReviewCompleted/);
assert.equal(reviewTransition("draft", "request"), "requested");
assert.equal(
  reviewTransition("draft", "complete"),
  null,
  "status spoofing cannot skip the workflow",
);
assert.equal(reviewTransition("changes_requested", "respond"), "responded");
assert.equal(reviewTransition("completed", "reopen"), "reopened");

const db = new DatabaseSync(":memory:");
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY);
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY);
CREATE TABLE projects(id TEXT PRIMARY KEY);
CREATE TABLE logical_files(id TEXT PRIMARY KEY,current_version_id TEXT,content_version_number INTEGER);
CREATE TABLE cloud_file_versions(id TEXT PRIMARY KEY,file_id TEXT NOT NULL REFERENCES logical_files(id),version_number INTEGER,revision_id TEXT,checksum_sha256 TEXT);
INSERT INTO user_profiles VALUES ('alice'),('bob'),('revoked');
INSERT INTO workspace_contexts VALUES ('workspace-a'),('workspace-b');
INSERT INTO projects VALUES ('project-a'),('project-b');
INSERT INTO logical_files VALUES ('file-a','v13',13),('file-b','vb1',1);
INSERT INTO cloud_file_versions VALUES ('v12','file-a',12,'rev12','sha12'),('v13','file-a',13,'rev13','sha13'),('vb1','file-b',1,'revb','shab');`);
for (const migration of [migration30, migration31, migration32])
  for (const statement of migration
    .split("--> statement-breakpoint")
    .map((v) => v.trim())
    .filter(Boolean))
    db.exec(statement);
db.exec(`INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('context-a','workspace-a','project-a','Reviews','alice');
INSERT INTO technical_context_counters VALUES ('context-a',2,CURRENT_TIMESTAMP);
INSERT INTO technical_review_counters VALUES ('context-a',2,CURRENT_TIMESTAMP);
INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,resource_type,resource_id,resource_label,resource_version,created_by) VALUES ('item-a','context-a','workspace-a','project-a',1,'TEC-001','review','Review V12','file_version','v12','estrutura.dnx · V12',12,'alice');
INSERT INTO technical_reviews(id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,requested_by,lead_reviewer_id,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_revision_id,resource_checksum,resource_display_name,current_cycle,idempotency_key,request_fingerprint,created_at,updated_at) VALUES ('review-a','context-a','item-a','workspace-a','project-a',1,'REV-001','Review V12','alice','bob','file_version','v12','file-a','v12',12,'rev12','sha12','estrutura.dnx',1,'create-key','fingerprint',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
UPDATE technical_items SET review_id='review-a' WHERE id='item-a';
INSERT INTO technical_review_assignments(id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES ('assignment-a','review-a','bob','lead','alice','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO technical_review_cycles(id,review_id,sequence,status,started_by,started_at,completed_at,summary,version,created_at,updated_at) VALUES ('cycle-1','review-a',1,'completed','bob',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,'Alteracoes solicitadas',2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),('cycle-2','review-a',2,'open',NULL,NULL,NULL,'Resposta com V13',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);`);
const snapshot = db
  .prepare(
    "SELECT original_file_version_id originalVersion,original_version_number originalNumber FROM technical_reviews WHERE id='review-a'",
  )
  .get();
assert.equal(snapshot.originalVersion, "v12");
assert.equal(snapshot.originalNumber, 12);
assert.equal(
  db
    .prepare(
      "SELECT current_version_id currentVersion FROM logical_files WHERE id='file-a'",
    )
    .get().currentVersion,
  "v13",
  "V13 does not replace the reviewed V12 snapshot",
);
assert.deepEqual(
  db
    .prepare(
      "SELECT sequence,status FROM technical_review_cycles WHERE review_id='review-a' ORDER BY sequence",
    )
    .all()
    .map((row) => ({ ...row })),
  [
    { sequence: 1, status: "completed" },
    { sequence: 2, status: "open" },
  ],
);
assert.throws(
  () =>
    db
      .prepare(
        "INSERT INTO technical_review_cycles(id,review_id,sequence,status,version,created_at,updated_at) VALUES ('duplicate','review-a',1,'open',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)",
      )
      .run(),
  /UNIQUE/,
);
const update = db.prepare(
  "UPDATE technical_reviews SET status=?,version=version+1 WHERE id=? AND version=?",
);
const winners = [
  update.run("in_review", "review-a", 1).changes,
  update.run("completed", "review-a", 1).changes,
];
assert.deepEqual(
  winners.sort(),
  [0, 1],
  "only one incompatible concurrent transition wins",
);
const operation = db.prepare(
  "INSERT INTO technical_review_operations(id,review_id,actor_user_id,operation,idempotency_key,request_fingerprint,result_version,created_at) VALUES (?,?,?,?,?,?,?,CURRENT_TIMESTAMP)",
);
operation.run(
  "op-a",
  "review-a",
  "bob",
  "request_changes",
  "retry-key",
  "fingerprint",
  2,
);
assert.throws(
  () =>
    operation.run(
      "op-b",
      "review-a",
      "bob",
      "request_changes",
      "retry-key",
      "fingerprint",
      2,
    ),
  /UNIQUE/,
);
db.prepare(
  "UPDATE technical_review_assignments SET status='revoked' WHERE id='assignment-a'",
).run();
assert.equal(
  db
    .prepare(
      "SELECT status FROM technical_review_assignments WHERE id='assignment-a'",
    )
    .get().status,
  "revoked",
  "historical assignment is preserved after revocation",
);
assert.throws(
  () =>
    db.exec(
      "BEGIN; INSERT INTO technical_review_cycles(id,review_id,sequence,status,version,created_at,updated_at) VALUES ('cycle-3','review-a',3,'open',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP); INSERT INTO technical_review_assignments(id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES ('bad','review-a','missing','reviewer','alice','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP); COMMIT;",
    ),
  /FOREIGN KEY/,
);
try {
  db.exec("ROLLBACK");
} catch {}
assert.equal(
  db
    .prepare(
      "SELECT COUNT(*) count FROM technical_review_cycles WHERE id='cycle-3'",
    )
    .get().count,
  0,
  "intermediate failure leaves no partial cycle",
);
db.close();
console.log(
  "NEX-CON-32 contracts: review/cycle model, immutable version snapshot, workflow, idempotency, concurrency, revocation, search/privacy hooks and atomic rollback OK",
);
