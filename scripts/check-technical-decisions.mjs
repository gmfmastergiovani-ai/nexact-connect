import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { technicalCapabilities } from "../app/modules/technical-context/domain/technical-context-policy.ts";
import { rationaleRequired } from "../app/modules/technical-context/domain/technical-decision.ts";

const [
  m30,
  m31,
  m32,
  m33,
  schema,
  repository,
  service,
  ui,
  search,
  notifications,
  activity,
] = await Promise.all([
  readFile("drizzle/0030_technical_context_core.sql", "utf8"),
  readFile("drizzle/0031_technical_collaboration.sql", "utf8"),
  readFile("drizzle/0032_technical_reviews.sql", "utf8"),
  readFile("drizzle/0033_technical_decisions.sql", "utf8"),
  readFile("db/schema.ts", "utf8"),
  readFile(
    "app/modules/technical-context/infrastructure/d1-decision-repository.ts",
    "utf8",
  ),
  readFile(
    "app/modules/technical-context/application/decision-service.ts",
    "utf8",
  ),
  readFile(
    "app/components/technical-context/TechnicalDecisionsPanel.tsx",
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
  readFile("app/modules/activity/domain/activity.ts", "utf8"),
]);
assert.match(
  schema,
  /technicalDecisions|technicalDecisionOperations|currentDecisionId|isBlocking/,
);
assert.match(
  m33,
  /uq_technical_decisions_current_review[\s\S]*WHERE `status`='current'/,
);
assert.match(
  m33,
  /file_version_id[\s\S]*resource_checksum[\s\S]*supersedes_decision_id/,
);
assert.match(repository, /DEC-\$\{String\(sequence\)\.padStart\(3, "0"\)\}/);
assert.match(repository, /Review must be completed/);
assert.match(repository, /Blocking technical issues prevent approval/);
assert.match(repository, /Only the current decision can be superseded/);
assert.match(repository, /technical_item_history/);
assert.match(repository, /audit_events/);
assert.match(repository, /domain_events/);
assert.match(service, /Unsupported or protected fields/);
assert.doesNotMatch(
  service,
  /raw\.(?:decidedBy|decidedAt|workspaceId|projectId|authority|status)/,
);
assert.match(ui, /Voce esta agindo especificamente/);
assert.match(ui, /nao constitui assinatura\s+digital certificada/);
assert.doesNotMatch(ui, /window\.prompt/);
assert.match(search, /technical_decisions[\s\S]*decided_by/);
assert.match(
  notifications,
  /TechnicalDecisionApproved[\s\S]*TechnicalDecisionProcessReopened/,
);
assert.match(activity, /technicaldecision/);
assert.equal(rationaleRequired("approved"), false);
assert.equal(rationaleRequired("approved_with_comments"), true);
assert.equal(rationaleRequired("rejected"), true);
const base = {
  projectStatus: "active",
  projectVisibility: "private",
  workspaceStatus: "active",
  workspaceRole: "member",
  owner: false,
  directRole: "editor",
  teamRole: null,
};
assert.equal(
  technicalCapabilities(base).includes("APPROVE_TECHNICAL_ITEM"),
  false,
  "reviewer/editor is not an approver",
);
assert.equal(
  technicalCapabilities({ ...base, owner: true }).includes(
    "APPROVE_TECHNICAL_ITEM",
  ),
  true,
  "owner receives an explicit simple-workflow capability",
);
assert.equal(
  technicalCapabilities({ ...base, directRole: "project_manager" }).includes(
    "APPROVE_TECHNICAL_ITEM",
  ),
  false,
  "project manager is not implicitly an approver",
);

const db = new DatabaseSync(":memory:");
db.exec(
  `PRAGMA foreign_keys=ON; CREATE TABLE user_profiles(id TEXT PRIMARY KEY); CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY); CREATE TABLE projects(id TEXT PRIMARY KEY); CREATE TABLE logical_files(id TEXT PRIMARY KEY,current_version_id TEXT,content_version_number INTEGER); CREATE TABLE cloud_file_versions(id TEXT PRIMARY KEY,file_id TEXT NOT NULL REFERENCES logical_files(id),version_number INTEGER,revision_id TEXT,checksum_sha256 TEXT); INSERT INTO user_profiles VALUES ('author'),('approver'),('reviewer'); INSERT INTO workspace_contexts VALUES ('wa'),('wb'); INSERT INTO projects VALUES ('pa'),('pb'); INSERT INTO logical_files VALUES ('fa','v13',13),('fb','vb1',1); INSERT INTO cloud_file_versions VALUES ('v12','fa',12,'rev12','sha12'),('v13','fa',13,'rev13','sha13'),('vb1','fb',1,'revb','shab');`,
);
for (const migration of [m30, m31, m32, m33])
  for (const statement of migration
    .split("--> statement-breakpoint")
    .map((v) => v.trim())
    .filter(Boolean))
    db.exec(statement);
db.exec(
  `INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('ca','wa','pa','Decision','author'); INSERT INTO technical_context_counters VALUES ('ca',2,CURRENT_TIMESTAMP); INSERT INTO technical_review_counters VALUES ('ca',2,CURRENT_TIMESTAMP); INSERT INTO technical_decision_counters VALUES ('ca',3,CURRENT_TIMESTAMP); INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,status,resource_type,resource_id,resource_label,resource_version,created_by,is_blocking) VALUES ('item','ca','wa','pa',1,'TEC-001','review','Review V12','closed','file_version','v12','estrutura.dnx · V12',12,'author',0); INSERT INTO technical_reviews(id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,status,requested_by,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_revision_id,resource_checksum,resource_display_name,current_cycle,idempotency_key,request_fingerprint,version,created_at,updated_at) VALUES ('review','ca','item','wa','pa',1,'REV-001','Review V12','completed','author','file_version','v12','fa','v12',12,'rev12','sha12','estrutura.dnx',1,'rk','rf',4,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP); INSERT INTO technical_review_cycles(id,review_id,sequence,status,completed_at,version,created_at,updated_at) VALUES ('cycle','review',1,'completed',CURRENT_TIMESTAMP,2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP); INSERT INTO technical_decisions(id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,rationale,status,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,metadata_json,version,created_at) VALUES ('d1','ca','review','cycle','wa','pa',1,'DEC-001','approved','approver',CURRENT_TIMESTAMP,'','current','file_version','v12','fa','v12',12,'rev12','sha12','estrutura.dnx','key-one','fp-one','{"selfApproval":false,"legalSignature":false}',1,CURRENT_TIMESTAMP); UPDATE technical_reviews SET current_decision_id='d1' WHERE id='review';`,
);
assert.deepEqual(
  { ...db
    .prepare(
      "SELECT file_version_id versionId,version_number number,resource_checksum checksum FROM technical_decisions WHERE id='d1'",
    )
    .get() },
  { versionId: "v12", number: 12, checksum: "sha12" },
);
assert.equal(
  db.prepare("SELECT current_version_id FROM logical_files WHERE id='fa'").get()
    .current_version_id,
  "v13",
);
assert.throws(
  () =>
    db
      .prepare(
        "INSERT INTO technical_decisions(id,technical_context_id,review_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,status,resource_type,resource_id,resource_display_name,idempotency_key,request_fingerprint,created_at) VALUES ('conflict','ca','review','wa','pa',2,'DEC-002','rejected','approver',CURRENT_TIMESTAMP,'current','project','pa','P','key-two','fp',CURRENT_TIMESTAMP)",
      )
      .run(),
  /UNIQUE/,
  "two current decisions cannot win",
);
db.exec(
  "UPDATE technical_decisions SET status='superseded',version=version+1 WHERE id='d1'; INSERT INTO technical_decisions(id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,rationale,status,supersedes_decision_id,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,version,created_at) VALUES ('d2','ca','review','cycle','wa','pa',2,'DEC-002','rejected','approver',CURRENT_TIMESTAMP,'Problema identificado','current','d1','file_version','v12','fa','v12',12,'rev12','sha12','estrutura.dnx','key-two','fp-two',1,CURRENT_TIMESTAMP); UPDATE technical_reviews SET current_decision_id='d2' WHERE id='review';",
);
assert.deepEqual(
  { ...db
    .prepare(
      "SELECT id,supersedes_decision_id previous FROM technical_decisions WHERE status='current'",
    )
    .get() },
  { id: "d2", previous: "d1" },
);
db.exec("BEGIN");
try {
  db.exec(
    "INSERT INTO technical_decision_operations VALUES ('op','d2','approver','reopen','retry-key','fp',2,CURRENT_TIMESTAMP); INSERT INTO technical_decision_operations VALUES ('op2','d2','approver','reopen','retry-key','different',2,CURRENT_TIMESTAMP); COMMIT",
  );
} catch {
  db.exec("ROLLBACK");
}
assert.equal(
  db
    .prepare(
      "SELECT COUNT(*) count FROM technical_decision_operations WHERE id='op'",
    )
    .get().count,
  0,
  "intermediate failure is atomic",
);
db.close();
console.log(
  "NEX-CON-33 contracts: decision/version snapshot, authority, rationale, blocking policy, spoofing protection, idempotency, concurrency, supersede chain, privacy hooks and atomic rollback OK",
);
