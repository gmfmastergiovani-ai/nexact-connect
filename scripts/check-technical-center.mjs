import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { D1TechnicalCenterRepository } from "../app/modules/technical-context/infrastructure/d1-technical-center-repository.ts";

const [m30,m31,m32,m33,m34,repository,service,ui,search,activity,shell,threat]=await Promise.all([
  ...["0030_technical_context_core.sql","0031_technical_collaboration.sql","0032_technical_reviews.sql","0033_technical_decisions.sql","0034_technical_center_indexes.sql"].map(name=>readFile(`drizzle/${name}`,"utf8")),
  readFile("app/modules/technical-context/infrastructure/d1-technical-center-repository.ts","utf8"),
  readFile("app/modules/technical-context/application/technical-center-service.ts","utf8"),
  readFile("app/components/technical-context/TechnicalCenterPage.tsx","utf8"),
  readFile("app/modules/search/infrastructure/database-search-providers.ts","utf8"),
  readFile("app/modules/activity/infrastructure/d1-activity-service.ts","utf8"),
  readFile("app/components/shell/AppShell.tsx","utf8"),
  readFile("docs/security/THREAT-MODEL-FASE-06.md","utf8"),
]);

assert.match(repository,/technicalCapabilities/);
assert.match(repository,/VIEW_TECHNICAL_CONTEXT/);
assert.match(repository,/CREATE_TECHNICAL_DECISION/);
assert.match(repository,/technical_items[\s\S]*technical_reviews[\s\S]*technical_decisions/);
assert.match(repository,/assignee_id=\?[\s\S]*technical_review_assignments/);
assert.match(repository,/due_at<CURRENT_TIMESTAMP/);
assert.doesNotMatch(repository,/localStorage|sessionStorage|OVERDUE/);
assert.match(service,/workspaceId is required/);
assert.match(service,/projectId is required/);
assert.match(repository,/Invalid cursor/);
assert.match(ui,/As contagens representam trabalho acionável, não produtividade/);
assert.match(ui,/Versão analisada: V/);
assert.match(ui,/Somente vencidos/);
assert.match(ui,/Nenhum item nesta visão/);
assert.match(shell,/Central Técnica/);
assert.match(activity,/D1TechnicalCenterRepository/);
assert.match(search,/"technical_contexts"[\s\S]*"technical_items"[\s\S]*"technical_reviews"[\s\S]*"technical_decisions"/);
assert.match(m34,/idx_technical_items_workspace_status_updated/);
assert.match(m34,/idx_technical_reviews_workspace_status_updated/);
assert.match(m34,/idx_technical_decisions_workspace_status_decided/);
assert.match(m34,/PRAGMA optimize/);
assert.match(threat,/IDOR|BOLA/);

const raw=new DatabaseSync(":memory:");
raw.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY,display_name TEXT NOT NULL,status TEXT DEFAULT 'active');
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY,status TEXT NOT NULL);
CREATE TABLE workspace_memberships(workspace_id TEXT,user_id TEXT,status TEXT,role TEXT,PRIMARY KEY(workspace_id,user_id));
CREATE TABLE projects(id TEXT PRIMARY KEY,workspace_id TEXT,name TEXT,status TEXT,visibility TEXT,owner_user_id TEXT);
CREATE TABLE project_memberships(project_id TEXT,user_id TEXT,role TEXT,status TEXT,expires_at TEXT);
CREATE TABLE workspace_teams(id TEXT PRIMARY KEY,status TEXT);
CREATE TABLE workspace_team_memberships(team_id TEXT,user_id TEXT,status TEXT);
CREATE TABLE project_team_participations(project_id TEXT,team_id TEXT,role TEXT,status TEXT);
CREATE TABLE logical_files(id TEXT PRIMARY KEY,current_version_id TEXT,content_version_number INTEGER);
CREATE TABLE cloud_file_versions(id TEXT PRIMARY KEY,file_id TEXT REFERENCES logical_files(id),version_number INTEGER,revision_id TEXT,checksum_sha256 TEXT);
INSERT INTO user_profiles VALUES ('user-a','Ana','active'),('user-b','Bruno','active');
INSERT INTO workspace_contexts VALUES ('wa','active'),('wb','active');
INSERT INTO workspace_memberships VALUES ('wa','user-a','active','member'),('wb','user-b','active','member');
INSERT INTO projects VALUES ('pa','wa','Projeto A','active','private','user-a'),('pb','wb','Projeto secreto','active','private','user-b');
INSERT INTO logical_files VALUES ('fa','v13',13),('fb','vb1',1);
INSERT INTO cloud_file_versions VALUES ('v12','fa',12,'r12','s12'),('v13','fa',13,'r13','s13'),('vb1','fb',1,'rb','sb');`);
for(const migration of [m30,m31,m32,m33,m34]) for(const statement of migration.split("--> statement-breakpoint").map(value=>value.trim()).filter(Boolean)) raw.exec(statement);
raw.exec(`
INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('ca','wa','pa','A','user-a'),('cb','wb','pb','B','user-b');
INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,description,priority,status,assignee_id,created_by,due_at,resource_type,resource_id,resource_label,resource_version,created_at,updated_at)
VALUES ('ia','ca','wa','pa',1,'PEN-001','issue','Pendência A','acionável','critical','open','user-a','user-a','2000-01-01T00:00:00.000Z','file','fa','modelo.dnx',13,'2026-01-01','2026-01-02'),
('ia2','ca','wa','pa',2,'PEN-002','issue','Resolvida','histórica','high','resolved','user-a','user-a','2000-01-01T00:00:00.000Z','project','pa','Projeto A',NULL,'2026-01-01','2026-01-02'),
('iv','ca','wa','pa',3,'PEN-003','issue','Referência histórica V12','versão posterior','normal','open',NULL,'user-a','2099-01-01T00:00:00.000Z','file_version','v12','modelo.dnx · V12',12,'2026-01-01','2026-01-02'),
('ib','cb','wb','pb',1,'PEN-999','issue','Segredo B','privado','critical','open','user-b','user-b','2000-01-01T00:00:00.000Z','file','fb','segredo.dnx',1,'2026-01-01','2026-01-02');
INSERT INTO technical_reviews(id,technical_context_id,technical_item_id,workspace_id,project_id,sequence,number,title,status,priority,requested_by,lead_reviewer_id,resource_type,resource_id,file_id,original_file_version_id,original_version_number,resource_display_name,current_cycle,due_at,idempotency_key,request_fingerprint,created_at,updated_at)
VALUES ('ra','ca','ia','wa','pa',1,'REV-001','Revisão atribuída','in_review','high','user-b','user-a','file_version','v12','fa','v12',12,'modelo.dnx',1,'2099-01-01','r1','f1','2026-01-01','2026-01-03'),
('rr','ca','ia','wa','pa',2,'REV-002','Aguardando resposta','changes_requested','normal','user-a','user-b','file_version','v12','fa','v12',12,'modelo.dnx',1,'2099-01-01','r2','f2','2026-01-01','2026-01-04'),
('rw','ca','ia','wa','pa',3,'REV-003','Aguardando decisão','completed','normal','user-a','user-b','file_version','v12','fa','v12',12,'modelo.dnx',1,NULL,'r3','f3','2026-01-01','2026-01-05'),
('rd','ca','ia','wa','pa',4,'REV-004','Decidida V12','completed','normal','user-a','user-b','file_version','v12','fa','v12',12,'modelo.dnx',1,NULL,'r4','f4','2026-01-01','2026-01-06');
INSERT INTO technical_review_assignments(id,review_id,reviewer_id,role,assigned_by,status,assigned_at,updated_at) VALUES ('aa','ra','user-a','lead','user-a','active','2026-01-01','2026-01-01');
INSERT INTO technical_decisions(id,technical_context_id,review_id,workspace_id,project_id,sequence,number,decision_type,decided_by,decided_at,status,resource_type,resource_id,file_id,file_version_id,version_number,resource_display_name,idempotency_key,request_fingerprint,created_at)
VALUES ('da','ca','rd','wa','pa',1,'DEC-001','approved','user-a','2026-01-07','current','file_version','v12','fa','v12',12,'modelo.dnx','d1','df1','2026-01-07');
UPDATE technical_reviews SET current_decision_id='da' WHERE id='rd';`);

class D1Compat{
  constructor(database){this.database=database;}
  prepare(sql){const statement=this.database.prepare(sql);let bindings=[];return{bind(...values){bindings=values;return this;},async all(){return{results:statement.all(...bindings)};},async first(){return statement.get(...bindings)??null;}};}
}
const db=new D1Compat(raw),repo=new D1TechnicalCenterRepository(db);
const query={scope:"personal",view:"all",sort:"updatedAt",direction:"desc",limit:50};
const result=await repo.get("user-a",query);
assert.equal(result.summary.myPending,1,"resolved historical item is not actionable");
assert.equal(result.summary.awaitingResponse,1,"waiting response comes from the workflow");
assert.equal(result.summary.awaitingReview,1,"only an active reviewer assignment is actionable");
assert.equal(result.summary.awaitingDecision,1,"only a current decision capability exposes the queue");
assert.equal(result.summary.overdue,1,"only currently actionable overdue work is counted");
assert.equal(result.items.some(item=>item.projectId==="pb"),false,"cross-workspace resources are absent");
assert.equal(result.items.some(item=>item.title.includes("Segredo")),false,"private titles do not leak");
assert.equal(result.items.find(item=>item.id==="iv")?.currentVersion,13,"file-version items expose the current logical version without changing their V12 snapshot");
assert.equal(result.recentDecisions[0].analysedVersion,12);
assert.equal(result.recentDecisions[0].currentVersion,13);
assert.equal(result.recentDecisions[0].newerVersionPending,true,"V13 is not presented as approved");
await assert.rejects(()=>repo.get("user-a",{...query,scope:"project",projectId:"pb"}),/Technical center/,"IDOR/BOLA is hidden as not found");
const samples=[];
for(let index=0;index<120;index++){const started=performance.now();await repo.get("user-a",query);samples.push(performance.now()-started);}
samples.sort((a,b)=>a-b);
const percentile=value=>Number(samples[Math.min(samples.length-1,Math.ceil(samples.length*value)-1)].toFixed(2));
const performanceBudget={p50:percentile(.5),p95:percentile(.95),p99:percentile(.99)};
assert.ok(performanceBudget.p95<250,`central p95 exceeded the local contract: ${performanceBudget.p95} ms`);
raw.exec("UPDATE workspace_memberships SET status='revoked' WHERE workspace_id='wa' AND user_id='user-a'");
const revoked=await repo.get("user-a",query);
assert.deepEqual(revoked.summary,{myPending:0,awaitingResponse:0,awaitingReview:0,awaitingDecision:0,overdue:0,priority:0});
assert.equal(revoked.items.length,0,"revocation invalidates central visibility immediately");
raw.close();
console.log(`NEX-CON-34 contracts: authorized aggregation, workflow-derived queues, counts privacy, version divergence, scoped search hooks, revocation, IDOR/BOLA, indexes and responsive UI OK; local D1 p50=${performanceBudget.p50}ms p95=${performanceBudget.p95}ms p99=${performanceBudget.p99}ms`);
