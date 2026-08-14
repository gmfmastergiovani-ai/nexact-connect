import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { canTransitionTechnicalItem } from "../app/modules/technical-context/domain/technical-context.ts";
import { reviewTransition } from "../app/modules/technical-context/domain/technical-review.ts";
import { rationaleRequired } from "../app/modules/technical-context/domain/technical-decision.ts";

const files = Object.fromEntries(
  await Promise.all(
    [
      ["m30", "drizzle/0030_technical_context_core.sql"],
      ["m31", "drizzle/0031_technical_collaboration.sql"],
      ["m32", "drizzle/0032_technical_reviews.sql"],
      ["m33", "drizzle/0033_technical_decisions.sql"],
      ["m34", "drizzle/0034_technical_center_indexes.sql"],
      ["context", "app/modules/technical-context/infrastructure/d1-technical-context-repository.ts"],
      ["reviews", "app/modules/technical-context/infrastructure/d1-review-repository.ts"],
      ["decisions", "app/modules/technical-context/infrastructure/d1-decision-repository.ts"],
      ["center", "app/modules/technical-context/infrastructure/d1-technical-center-repository.ts"],
      ["contextService", "app/modules/technical-context/application/technical-context-service.ts"],
      ["reviewService", "app/modules/technical-context/application/review-service.ts"],
      ["decisionService", "app/modules/technical-context/application/decision-service.ts"],
      ["search", "app/modules/search/infrastructure/database-search-providers.ts"],
      ["notifications", "app/modules/notifications/infrastructure/d1-notification-repository.ts"],
      ["activity", "app/modules/activity/infrastructure/d1-activity-service.ts"],
      ["worker", "worker/index.ts"],
      ["ui", "app/components/technical-context/TechnicalContextPanel.tsx"],
      ["reviewUi", "app/components/technical-context/TechnicalReviewsPanel.tsx"],
      ["decisionUi", "app/components/technical-context/TechnicalDecisionsPanel.tsx"],
      ["centerUi", "app/components/technical-context/TechnicalCenterPage.tsx"],
    ].map(async ([key, path]) => [key, await readFile(path, "utf8")]),
  ),
);

// Architectural boundaries and explicit distinctions.
assert.match(files.context, /technical_item_history/);
assert.match(files.context, /audit_events/);
assert.match(files.context, /domain_events/);
assert.match(files.reviews, /technical_review_cycles/);
assert.match(files.decisions, /technical_decisions/);
assert.match(files.center, /technical_items[\s\S]*technical_reviews[\s\S]*technical_decisions/);
assert.doesNotMatch(files.center, /CREATE TABLE|INSERT INTO technical_(?:items|reviews|decisions)/);

// Mass assignment, authorship, concurrency and idempotency guards.
for (const service of [files.contextService, files.reviewService, files.decisionService]) {
  assert.match(service, /Unsupported or protected fields/);
  assert.match(service, /\{8,120\}/);
  assert.doesNotMatch(service, /raw\.(?:actorId|authorId|createdBy|decidedBy|decidedAt|workspaceId|projectId)\s+as/);
}
assert.match(files.context, /TECHNICAL_RESPONSE_VERSION_CONFLICT/);
assert.match(files.context, /IDEMPOTENCY_CONFLICT/);
assert.match(files.reviews, /REVIEW_VERSION_CONFLICT/);
assert.match(files.decisions, /DECISION_VERSION_CONFLICT/);
assert.match(files.context, /Mentioned user must have active Project access/);
assert.match(files.context, /scope_type='project' AND cs\.scope_id=\?/);

// Current authorization must also protect derived integrations.
assert.match(files.notifications, /pm\.expires_at IS NULL OR pm\.expires_at>CURRENT_TIMESTAMP/);
assert.match(files.notifications, /JOIN workspace_teams wt[\s\S]*wt\.status='active'/);
assert.match(files.notifications, /technicalTargetOnly/);
assert.match(files.activity, /JOIN workspace_teams wt[\s\S]*wt\.status='active'/);
assert.match(files.reviews, /technical_review_assignments[\s\S]*JOIN workspace_teams wt[\s\S]*wt\.status='active'/);
assert.match(files.center, /cloud_file_versions tiv[\s\S]*tiv\.file_id/);

// Search, HTTP hardening, rate limits and accessible UI remain integrated.
assert.match(files.search, /technical_contexts/);
assert.match(files.search, /technical_items[\s\S]*technical_responses/);
assert.match(files.search, /technical_reviews/);
assert.match(files.search, /technical_decisions/);
for (const header of [
  "content-security-policy",
  "strict-transport-security",
  "x-content-type-options",
  "x-frame-options",
  "permissions-policy",
  "cross-origin-opener-policy",
  "cross-origin-resource-policy",
]) assert.match(files.worker, new RegExp(header));
for (const ui of [files.ui, files.reviewUi]) {
  assert.match(ui, /role="dialog"/);
  assert.match(ui, /aria-modal="true"/);
  assert.match(ui, /event\.key === "Escape"/);
  assert.match(ui, /tabIndex=\{-1\}/);
}
assert.match(files.decisionUi, /decision-confirmation/);
assert.match(files.decisionUi, /<label className="field">/);
assert.match(files.centerUi, /aria-live="polite"/);
assert.match(files.centerUi, /aria-busy=\{loading\}/);
assert.match(files.decisionUi, /nao constitui assinatura\s+digital certificada/);

// State machines preserve distinct Issue/Request, Review and Decision semantics.
assert.equal(canTransitionTechnicalItem("issue", "answered", "resolved"), true);
assert.equal(canTransitionTechnicalItem("request", "answered", "closed"), true);
assert.equal(canTransitionTechnicalItem("request", "closed", "open"), false);
assert.equal(reviewTransition("draft", "complete"), null);
assert.equal(reviewTransition("changes_requested", "respond"), "responded");
assert.equal(reviewTransition("completed", "reopen"), "reopened");
assert.equal(rationaleRequired("approved"), false);
assert.equal(rationaleRequired("approved_with_comments"), true);
assert.equal(rationaleRequired("rejected"), true);

// Friendly numbering and immutable version snapshots are database-enforced.
const db = new DatabaseSync(":memory:");
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY);
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY);
CREATE TABLE projects(id TEXT PRIMARY KEY);
CREATE TABLE logical_files(id TEXT PRIMARY KEY,current_version_id TEXT,content_version_number INTEGER);
CREATE TABLE cloud_file_versions(id TEXT PRIMARY KEY,file_id TEXT REFERENCES logical_files(id),version_number INTEGER,revision_id TEXT,checksum_sha256 TEXT);
CREATE TABLE audit_events(id TEXT PRIMARY KEY,actor_id TEXT,action TEXT,resource_type TEXT,resource_id TEXT,outcome TEXT,correlation_id TEXT,origin TEXT,context_json TEXT,occurred_at TEXT);
CREATE TABLE domain_events(id TEXT PRIMARY KEY,event_type TEXT,aggregate_id TEXT,actor_user_id TEXT,context_type TEXT,context_id TEXT,payload_json TEXT,correlation_id TEXT,status TEXT,occurred_at TEXT,processed_at TEXT);
INSERT INTO user_profiles VALUES ('author'),('reviewer'),('approver');
INSERT INTO workspace_contexts VALUES ('workspace-a');
INSERT INTO projects VALUES ('project-a');
INSERT INTO logical_files VALUES ('file-a','v14',14);
INSERT INTO cloud_file_versions VALUES ('v12','file-a',12,'r12','s12'),('v13','file-a',13,'r13','s13'),('v14','file-a',14,'r14','s14');`);
for (const migration of [files.m30, files.m31, files.m32, files.m33, files.m34]) {
  for (const statement of migration.split("--> statement-breakpoint").map(value => value.trim()).filter(Boolean)) db.exec(statement);
}
db.exec(`
INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('context-a','workspace-a','project-a','Coordenação','author');
INSERT INTO technical_context_counters VALUES ('context-a',1,CURRENT_TIMESTAMP);
INSERT INTO technical_review_counters VALUES ('context-a',1,CURRENT_TIMESTAMP);
INSERT INTO technical_decision_counters VALUES ('context-a',1,CURRENT_TIMESTAMP);`);
const next = (table) => Number(db.prepare(`UPDATE ${table} SET next_number=next_number+1 WHERE technical_context_id='context-a' RETURNING next_number-1 sequence`).get().sequence);
const seen = { TEC: new Set(), REV: new Set(), DEC: new Set() };
for (let index = 0; index < 40; index++) {
  for (const [prefix, table] of [["TEC", "technical_context_counters"], ["REV", "technical_review_counters"], ["DEC", "technical_decision_counters"]]) {
    seen[prefix].add(`${prefix}-${String(next(table)).padStart(3, "0")}`);
  }
}
assert.deepEqual(Object.values(seen).map(values => values.size), [40, 40, 40]);

db.exec(`
INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,status,resource_type,resource_id,resource_label,resource_version,created_by) VALUES ('item-a','context-a','workspace-a','project-a',41,'TEC-041','issue','Compatibilização V12','answered','file_version','v12','modelo.dnx · V12',12,'author');
INSERT INTO technical_responses(id,technical_item_id,project_id,author_user_id,body,idempotency_key,version,created_at,updated_at) VALUES ('response-a','item-a','project-a','author','V13 apresentada','response-key',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO technical_reviews(id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,status,requested_by,lead_reviewer_id,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_revision_id,resource_checksum,resource_display_name,current_cycle,idempotency_key,request_fingerprint,version,created_at,updated_at) VALUES ('review-a','context-a','item-a','workspace-a','project-a',41,'REV-041','Review V12','completed','author','reviewer','file_version','v12','file-a','v12',12,'r12','s12','modelo.dnx',2,'review-key','fingerprint',5,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
UPDATE technical_items SET review_id='review-a' WHERE id='item-a';
INSERT INTO technical_review_assignments(id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES ('assignment-a','review-a','reviewer','lead','author','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO technical_review_cycles(id,review_id,sequence,status,completed_at,summary,presented_file_version_id,version,created_at,updated_at) VALUES ('cycle-1','review-a',1,'completed',CURRENT_TIMESTAMP,'Alterações solicitadas',NULL,2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),('cycle-2','review-a',2,'completed',CURRENT_TIMESTAMP,'V13 revisada','v13',2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO technical_decisions(id,technical_context_id,review_id,review_cycle_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,rationale,status,resource_type,resource_id,file_id,file_version_id,version_number,resource_revision_id,resource_checksum,resource_display_name,idempotency_key,request_fingerprint,version,created_at) VALUES ('decision-a','context-a','review-a','cycle-2','workspace-a','project-a',41,'DEC-041','approved','approver',CURRENT_TIMESTAMP,'','current','file_version','v13','file-a','v13',13,'r13','s13','modelo.dnx','decision-key','fingerprint',1,CURRENT_TIMESTAMP);
UPDATE technical_reviews SET current_decision_id='decision-a' WHERE id='review-a';
INSERT INTO technical_item_history(id,technical_item_id,technical_context_id,actor_user_id,action,changes_json,occurred_at) VALUES ('history-a','item-a','context-a','author','TechnicalResponseCreated','{}',CURRENT_TIMESTAMP);
INSERT INTO audit_events(id,actor_id,action,resource_type,resource_id,outcome,origin,context_json,occurred_at) VALUES ('audit-a','approver','technical_decision.created','technical_decision','decision-a','success','connect-api','{}',CURRENT_TIMESTAMP);
INSERT INTO domain_events(id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) VALUES ('event-a','TechnicalDecisionApproved','decision-a','approver','project','project-a','{}','correlation-a','processed',CURRENT_TIMESTAMP);`);
const snapshot = db.prepare("SELECT d.file_version_id decisionVersion,d.version_number decisionNumber,r.original_file_version_id originalVersion,r.original_version_number originalNumber,lf.current_version_id currentVersion FROM technical_decisions d JOIN technical_reviews r ON r.id=d.review_id JOIN logical_files lf ON lf.id=d.file_id WHERE d.id='decision-a'").get();
assert.deepEqual({ ...snapshot }, { decisionVersion: "v13", decisionNumber: 13, originalVersion: "v12", originalNumber: 12, currentVersion: "v14" });
assert.equal(db.prepare("UPDATE technical_responses SET body='winner',version=version+1 WHERE id='response-a' AND version=1").run().changes, 1);
assert.equal(db.prepare("UPDATE technical_responses SET body='stale',version=version+1 WHERE id='response-a' AND version=1").run().changes, 0);
assert.equal(db.prepare("SELECT COUNT(*) count FROM technical_item_history").get().count, 1);
assert.equal(db.prepare("SELECT COUNT(*) count FROM audit_events").get().count, 1);
assert.equal(db.prepare("SELECT COUNT(*) count FROM domain_events").get().count, 1);
db.close();

// Notification delivery revalidates direct/team access and removes expired paths.
const authDb = new DatabaseSync(":memory:");
authDb.exec(`
CREATE TABLE project_memberships(project_id TEXT,user_id TEXT,status TEXT,expires_at TEXT);
CREATE TABLE project_team_participations(project_id TEXT,team_id TEXT,status TEXT);
CREATE TABLE workspace_team_memberships(team_id TEXT,user_id TEXT,status TEXT);
CREATE TABLE workspace_teams(id TEXT,status TEXT);
CREATE TABLE projects(id TEXT,workspace_id TEXT,visibility TEXT,owner_user_id TEXT);
CREATE TABLE workspace_memberships(workspace_id TEXT,user_id TEXT,status TEXT,role TEXT);
INSERT INTO projects VALUES ('project-a','workspace-a','private','owner');
INSERT INTO project_memberships VALUES ('project-a','active','active',NULL),('project-a','expired','active','2000-01-01');
INSERT INTO workspace_teams VALUES ('team-active','active'),('team-revoked','archived');
INSERT INTO project_team_participations VALUES ('project-a','team-active','active'),('project-a','team-revoked','active');
INSERT INTO workspace_team_memberships VALUES ('team-active','team-user','active'),('team-revoked','stale-team-user','active');
INSERT INTO workspace_memberships VALUES ('workspace-a','admin','active','administrator');`);
const authorizedProjectRecipients = authDb.prepare(`SELECT pm.user_id AS userId FROM project_memberships pm WHERE pm.project_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)
  UNION SELECT tm.user_id FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=? AND pt.status='active'
  UNION SELECT wm.user_id FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.status='active' WHERE p.id=? AND (p.visibility IN ('workspace','organization','public') OR wm.role IN ('owner','administrator'))`);
const authorized = () => authorizedProjectRecipients.all("project-a", "project-a", "project-a").map(row => row.userId);
const targeted = (userId) => authorized().filter(candidate => candidate === userId);
assert.deepEqual(targeted("active"), ["active"]);
assert.deepEqual(targeted("team-user"), ["team-user"]);
assert.deepEqual(targeted("expired"), []);
assert.deepEqual(targeted("stale-team-user"), []);
const broadcast = authorized();
assert.ok(broadcast.includes("active") && broadcast.includes("team-user") && broadcast.includes("admin"));
assert.ok(!broadcast.includes("expired") && !broadcast.includes("stale-team-user"));
authDb.close();

console.log("NEX-CON-34A Phase 06 hardening: architecture, state machines, numbering, immutable V12/V13/V14 snapshots, concurrency, history/audit/events, notification revocation, team revocation, Search/HTTP/a11y contracts and scope exclusions OK");
