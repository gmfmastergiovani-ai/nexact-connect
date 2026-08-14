import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { DatabaseSync } from "node:sqlite";

const migrations = await Promise.all(
  ["0030_technical_context_core.sql", "0031_technical_collaboration.sql", "0032_technical_reviews.sql", "0033_technical_decisions.sql", "0034_technical_center_indexes.sql"].map((name) =>
    readFile(`drizzle/${name}`, "utf8"),
  ),
);
const db = new DatabaseSync(":memory:");
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY,display_name TEXT,status TEXT);
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY,status TEXT);
CREATE TABLE workspace_memberships(workspace_id TEXT,user_id TEXT,status TEXT,role TEXT);
CREATE TABLE projects(id TEXT PRIMARY KEY,workspace_id TEXT,name TEXT,status TEXT,visibility TEXT,owner_user_id TEXT);
CREATE TABLE project_memberships(project_id TEXT,user_id TEXT,role TEXT,status TEXT,expires_at TEXT);
CREATE TABLE workspace_teams(id TEXT PRIMARY KEY,status TEXT);
CREATE TABLE workspace_team_memberships(team_id TEXT,user_id TEXT,status TEXT);
CREATE TABLE project_team_participations(project_id TEXT,team_id TEXT,role TEXT,status TEXT);
CREATE TABLE logical_files(id TEXT PRIMARY KEY,current_version_id TEXT,content_version_number INTEGER);
CREATE TABLE cloud_file_versions(id TEXT PRIMARY KEY,file_id TEXT REFERENCES logical_files(id),version_number INTEGER,revision_id TEXT,checksum_sha256 TEXT);
CREATE TABLE audit_events(id TEXT PRIMARY KEY,actor_id TEXT,action TEXT,resource_type TEXT,resource_id TEXT,outcome TEXT,correlation_id TEXT,origin TEXT,context_json TEXT,occurred_at TEXT);
CREATE TABLE domain_events(id TEXT PRIMARY KEY,event_type TEXT,aggregate_id TEXT,actor_user_id TEXT,context_type TEXT,context_id TEXT,payload_json TEXT,correlation_id TEXT,status TEXT,occurred_at TEXT,processed_at TEXT);
INSERT INTO user_profiles VALUES ('actor','Ana','active'),('reviewer','Bruno','active'),('approver','Carla','active');
INSERT INTO workspace_contexts VALUES ('workspace-a','active');
INSERT INTO workspace_memberships VALUES ('workspace-a','actor','active','member');
INSERT INTO projects VALUES ('project-a','workspace-a','Projeto técnico','active','private','actor');
INSERT INTO project_memberships VALUES ('project-a','actor','owner','active',NULL),('project-a','reviewer','collaborator','active',NULL),('project-a','approver','manager','active',NULL);
INSERT INTO logical_files VALUES ('file-a','v13',13);
INSERT INTO cloud_file_versions VALUES ('v12','file-a',12,'r12','s12'),('v13','file-a',13,'r13','s13');`);
for (const migration of migrations) {
  for (const statement of migration.split("--> statement-breakpoint").map((value) => value.trim()).filter(Boolean)) db.exec(statement);
}
db.exec(`INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('context-a','workspace-a','project-a','Coordenação','actor');
INSERT INTO technical_context_counters VALUES ('context-a',81,CURRENT_TIMESTAMP);
INSERT INTO technical_review_counters VALUES ('context-a',41,CURRENT_TIMESTAMP);
INSERT INTO technical_decision_counters VALUES ('context-a',21,CURRENT_TIMESTAMP);`);

const insertItem = db.prepare("INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,description,priority,status,assignee_id,created_by,due_at,resource_type,resource_id,resource_label,resource_version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
for (let index = 1; index <= 80; index += 1) {
  insertItem.run(`item-${index}`, "context-a", "workspace-a", "project-a", index, `TEC-${String(index).padStart(3, "0")}`, index % 3 ? "issue" : "request", `Item técnico ${index}`, "Evidência objetiva", index % 5 ? "normal" : "high", index % 7 ? "open" : "resolved", "actor", "actor", "2099-01-01", "file_version", "v12", "modelo.dnx · V12", 12, "2026-01-01", "2026-01-02");
}
const insertReview = db.prepare("INSERT INTO technical_reviews(id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,status,priority,requested_by,lead_reviewer_id,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_revision_id,resource_checksum,resource_display_name,current_cycle,idempotency_key,request_fingerprint,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
for (let index = 1; index <= 40; index += 1) {
  insertReview.run(`review-${index}`, "context-a", `item-${index}`, "workspace-a", "project-a", index, `REV-${String(index).padStart(3, "0")}`, `Review ${index}`, index % 4 ? "in_review" : "completed", "normal", "actor", "reviewer", "file_version", "v12", "file-a", "v12", 12, "r12", "s12", "modelo.dnx", 1, `review-key-${index}`, `review-fingerprint-${index}`, 1, "2026-01-01", "2026-01-02");
  db.prepare("INSERT INTO technical_review_assignments(id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES (?,?,?,?,?,?,?,?)").run(`assignment-${index}`, `review-${index}`, "reviewer", "lead", "actor", "active", "2026-01-01", "2026-01-01");
  db.prepare("INSERT INTO technical_review_cycles(id,review_id,sequence,status,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").run(`cycle-${index}`, `review-${index}`, 1, index % 4 ? "in_review" : "completed", 1, "2026-01-01", "2026-01-02");
}
for (let index = 4; index <= 40; index += 4) {
  db.prepare("INSERT INTO technical_decisions(id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,status,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,version,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(`decision-${index}`, "context-a", `review-${index}`, `cycle-${index}`, "workspace-a", "project-a", index / 4, `DEC-${String(index / 4).padStart(3, "0")}`, "approved", "approver", "2026-01-03", "current", "file_version", "v12", "file-a", "v12", 12, "r12", "s12", "modelo.dnx", `decision-key-${index}`, `decision-fingerprint-${index}`, 1, "2026-01-03");
}
for (let index = 1; index <= 80; index += 1) {
  db.prepare("INSERT INTO technical_item_history(id,technical_item_id,technical_context_id,actor_user_id,action,changes_json,occurred_at) VALUES (?,?,?,?,?,?,?)").run(`history-${index}`, `item-${index}`, "context-a", "actor", "TechnicalItemCreated", "{}", "2026-01-01");
}
db.prepare("INSERT INTO technical_responses(id,technical_item_id,project_id,author_user_id,body,idempotency_key,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)").run("response-base", "item-1", "project-a", "actor", "Resposta", "base-key", 1, "2026-01-01", "2026-01-01");

function percentiles(values) {
  const sorted = values.toSorted((left, right) => left - right);
  const at = (ratio) => Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1)].toFixed(3));
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99) };
}
function measure(name, operation, samples = 80, warmups = 10) {
  for (let index = 0; index < warmups; index += 1) operation(index);
  const values = [];
  for (let index = 0; index < samples; index += 1) {
    const started = performance.now();
    operation(index);
    values.push(performance.now() - started);
  }
  return { name, samples, ...percentiles(values) };
}

const contextList = db.prepare("SELECT id,name FROM technical_contexts WHERE workspace_id=? AND project_id=? ORDER BY created_at LIMIT 50");
const itemList = db.prepare("SELECT id,number,title,status,priority FROM technical_items WHERE technical_context_id=? ORDER BY updated_at DESC LIMIT 50");
const itemDetail = db.prepare("SELECT ti.*,lf.current_version_id FROM technical_items ti LEFT JOIN cloud_file_versions fv ON ti.resource_type='file_version' AND fv.id=ti.resource_id LEFT JOIN logical_files lf ON lf.id=fv.file_id WHERE ti.id=? AND ti.project_id=?");
const reviewList = db.prepare("SELECT id,number,title,status FROM technical_reviews WHERE technical_context_id=? ORDER BY updated_at DESC LIMIT 50");
const reviewDetail = db.prepare("SELECT r.id,r.status,r.version,a.reviewer_id,c.status cycle_status FROM technical_reviews r LEFT JOIN technical_review_assignments a ON a.review_id=r.id AND a.status='active' LEFT JOIN technical_review_cycles c ON c.review_id=r.id AND c.sequence=r.current_cycle WHERE r.id=?");
const history = db.prepare("SELECT action,actor_user_id,occurred_at FROM technical_item_history WHERE technical_item_id=? ORDER BY occurred_at DESC LIMIT 100");
const search = db.prepare("SELECT id,number,title FROM technical_items WHERE workspace_id=? AND project_id=? AND (title LIKE ? OR description LIKE ?) ORDER BY updated_at DESC LIMIT 30");
const central = db.prepare("SELECT SUM(CASE WHEN assignee_id=? AND status NOT IN ('resolved','closed','cancelled') THEN 1 ELSE 0 END) my_pending,SUM(CASE WHEN due_at<CURRENT_TIMESTAMP AND status NOT IN ('resolved','closed','cancelled') THEN 1 ELSE 0 END) overdue FROM technical_items WHERE workspace_id=? AND project_id=?");
const authorization = db.prepare("SELECT p.id FROM projects p WHERE p.id=? AND p.workspace_id=? AND p.status!='archived' AND (p.owner_user_id=? OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)))");
const createResponse = db.prepare("INSERT INTO technical_responses(id,technical_item_id,project_id,author_user_id,body,idempotency_key,created_at,updated_at) VALUES ('response-bench','item-1','project-a','actor','Resposta medida','bench-key',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)");
const updateResponse = db.prepare("UPDATE technical_responses SET body='Resposta editada',version=version+1,edited_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id='response-base' AND author_user_id='actor' AND version=1");
const reviewTransition = db.prepare("UPDATE technical_reviews SET status='changes_requested',version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id='review-1' AND version=1");
const createDecision = db.prepare("INSERT INTO technical_decisions(id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,rationale,status,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,version,created_at) VALUES ('decision-bench','context-a','review-1','cycle-1','workspace-a','project-a',99,'DEC-099','approved','approver',CURRENT_TIMESTAMP,'','current','file_version','v12','file-a','v12',12,'r12','s12','modelo.dnx','decision-bench-key','decision-bench-fingerprint',1,CURRENT_TIMESTAMP)");
const rollback = (operation) => () => { db.exec("BEGIN"); try { operation.run(); } finally { db.exec("ROLLBACK"); } };

const metrics = [
  measure("technical_context_list", () => contextList.all("workspace-a", "project-a")),
  measure("technical_item_list", () => itemList.all("context-a")),
  measure("technical_item_detail", () => itemDetail.get("item-1", "project-a")),
  measure("create_response", rollback(createResponse)),
  measure("update_response", rollback(updateResponse)),
  measure("review_list", () => reviewList.all("context-a")),
  measure("review_detail", () => reviewDetail.all("review-1")),
  measure("review_transition", rollback(reviewTransition)),
  measure("decision_creation", rollback(createDecision)),
  measure("technical_history", () => history.all("item-1")),
  measure("technical_center", () => central.get("actor", "workspace-a", "project-a")),
  measure("technical_search", () => search.all("workspace-a", "project-a", "%Item%", "%Item%")),
  measure("authorization_chain", () => authorization.get("project-a", "workspace-a", "actor", "actor")),
];
for (const metric of metrics) assert.ok(metric.p95 < 50, `${metric.name} local p95 exceeded 50ms: ${metric.p95}ms`);
db.close();
console.log(JSON.stringify({ environment: "Node SQLite in-memory/D1-compatible SQL", warmups: 10, metrics }, null, 2));
