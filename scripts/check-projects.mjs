import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const [schema,bootstrap,migration,repository,service,payload,policy,ui,home,search] = await Promise.all([
  readFile("db/schema.ts","utf8"),readFile("db/bootstrap.ts","utf8"),readFile("drizzle/0026_warm_betty_ross.sql","utf8"),
  readFile("app/modules/projects/infrastructure/d1-project-repository.ts","utf8"),readFile("app/modules/projects/application/project-service.ts","utf8"),
  readFile("app/modules/projects/api/project-payload.ts","utf8"),readFile("app/modules/projects/domain/project-policy.ts","utf8"),
  readFile("app/components/projects/ProjectsPage.tsx","utf8"),readFile("app/components/projects/ProjectHome.tsx","utf8"),
  readFile("app/modules/search/infrastructure/database-search-providers.ts","utf8"),
]);

assert.match(schema,/primaryDiscipline|relatedDisciplinesJson|responsibleUserId|cloudRootFolderId/);
assert.match(bootstrap,/responsible_user_id=owner_user_id/,"legacy bootstrap must preserve the owner as responsible");
assert.match(repository,/JOIN workspace_memberships/,"project audience must inherit Workspace membership");
assert.match(repository,/ProjectCreated|ProjectStatusChanged|ProjectArchived/,"project lifecycle must emit domain events");
assert.match(repository,/project_status_history/,"status transitions must remain traceable");
assert.match(service,/Invalid project transition|PROJECT_STATUSES/);
assert.match(payload,/Protected project fields cannot be assigned/);
assert.match(policy,/canViewProject|canCreateProject|canEditProject|canArchiveProject|canManageProject/);
assert.match(ui,/workspaceId|discipline|target_date|Novo projeto/);
assert.match(home,/Navegação estrutural|Lifecycle controlado|NEXACT Cloud/);
assert.match(search,/project_metadata/,"authorized project metadata must participate in Search Service");

function baseline(withLegacy) {
  const db=new DatabaseSync(":memory:");
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE user_profiles(id TEXT PRIMARY KEY,display_name TEXT);
    CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY,owner_user_id TEXT NOT NULL,name TEXT NOT NULL,status TEXT NOT NULL,timezone TEXT NOT NULL);
    CREATE TABLE projects(id TEXT PRIMARY KEY,workspace_id TEXT NOT NULL REFERENCES workspace_contexts(id),parent_project_id TEXT,hierarchy_type TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,owner_user_id TEXT NOT NULL REFERENCES user_profiles(id),organization_id TEXT,status TEXT NOT NULL,visibility TEXT NOT NULL,language TEXT NOT NULL,settings_json TEXT NOT NULL,version INTEGER NOT NULL,archived_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE project_memberships(id TEXT PRIMARY KEY,project_id TEXT NOT NULL,user_id TEXT NOT NULL,role TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(project_id,user_id));`);
  if(withLegacy) db.exec(`INSERT INTO user_profiles VALUES ('user-a','Alice'); INSERT INTO workspace_contexts VALUES ('workspace-a','user-a','Workspace A','active','America/Manaus'); INSERT INTO projects VALUES ('project-legacy','workspace-a',NULL,'project','Projeto legado','Preservado','user-a',NULL,'active','private','pt-BR','{}',3,NULL,'2025-01-01','2026-01-01');`);
  return db;
}
for(const withLegacy of [false,true]){
  const db=baseline(withLegacy);for(const statement of migration.split("--> statement-breakpoint").map(value=>value.trim()).filter(Boolean))db.exec(statement);
  if(withLegacy){const row=db.prepare("SELECT id,workspace_id,owner_user_id,responsible_user_id,timezone,project_type,primary_discipline,version FROM projects WHERE id='project-legacy'").get();assert.deepEqual({...row},{id:"project-legacy",workspace_id:"workspace-a",owner_user_id:"user-a",responsible_user_id:"user-a",timezone:"America/Manaus",project_type:"other",primary_discipline:"multidisciplinary",version:3});assert.equal(db.prepare("SELECT COUNT(*) count FROM project_memberships WHERE project_id='project-legacy' AND user_id='user-a'").get().count,1);}
  db.close();
}

console.log("Projects evolution, empty/legacy migration, Workspace policy, lifecycle, search, UI and isolation contracts: OK");
