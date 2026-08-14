import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { technicalCapabilities } from "../app/modules/technical-context/domain/technical-context-policy.ts";
import { canTransitionTechnicalItem } from "../app/modules/technical-context/domain/technical-context.ts";

const [
  migration,
  schema,
  repository,
  service,
  search,
  activity,
  notifications,
  qa,
  ui,
] = await Promise.all([
  readFile("drizzle/0030_technical_context_core.sql", "utf8"),
  readFile("db/schema.ts", "utf8"),
  readFile(
    "app/modules/technical-context/infrastructure/d1-technical-context-repository.ts",
    "utf8",
  ),
  readFile(
    "app/modules/technical-context/application/technical-context-service.ts",
    "utf8",
  ),
  readFile(
    "app/modules/search/infrastructure/database-search-providers.ts",
    "utf8",
  ),
  readFile("app/modules/activity/domain/activity.ts", "utf8"),
  readFile(
    "app/modules/notifications/application/notification-service.ts",
    "utf8",
  ),
  readFile("scripts/qa-api.mjs", "utf8"),
  readFile(
    "app/components/technical-context/TechnicalContextPanel.tsx",
    "utf8",
  ),
]);

assert.match(
  schema,
  /technicalContexts|technicalContextCounters|technicalItems|technicalItemHistory/,
);
assert.match(
  repository,
  /UPDATE technical_context_counters SET next_number=next_number\+1[\s\S]*RETURNING next_number-1 sequence/,
);
assert.match(repository, /idempotency_key/);
assert.match(repository, /file_version[\s\S]*version_number/);
assert.match(repository, /TECHNICAL_VERSION_CONFLICT/);
assert.match(service, /Unsupported or protected fields/);
assert.doesNotMatch(
  service,
  /raw\.(?:workspaceId|projectId|createdBy|actorId)\s*as/,
);
assert.match(search, /technical_items/);
assert.match(activity, /technicalitem/);
assert.match(notifications, /TechnicalItemAssigned/);
assert.match(ui, /projectCapabilities|idempotency-key|technical-modal/);
assert.match(qa, /technical mass assignment must be rejected/);
assert.match(qa, /technical item retry must be idempotent/);
assert.match(qa, /technical reference must preserve V1 after V2/);

const base = {
  projectStatus: "active",
  projectVisibility: "restricted",
  workspaceStatus: "active",
  workspaceRole: "contributor",
  owner: false,
  directRole: null,
  teamRole: null,
};
assert.deepEqual(
  technicalCapabilities(base),
  [],
  "Workspace membership alone cannot reveal a restricted Project",
);
assert.deepEqual(technicalCapabilities({ ...base, directRole: "viewer" }), [
  "VIEW_TECHNICAL_CONTEXT",
  "VIEW_TECHNICAL_ITEM",
  "VIEW_REVIEW",
  "VIEW_TECHNICAL_DECISION",
]);
assert.ok(
  technicalCapabilities({ ...base, directRole: "editor" }).includes(
    "EDIT_TECHNICAL_ITEM",
  ),
);
assert.deepEqual(
  technicalCapabilities({
    ...base,
    projectStatus: "archived",
    directRole: "editor",
  }),
  [
    "VIEW_TECHNICAL_CONTEXT",
    "VIEW_TECHNICAL_ITEM",
    "VIEW_REVIEW",
    "VIEW_TECHNICAL_DECISION",
  ],
);
assert.equal(canTransitionTechnicalItem("issue", "open", "in_progress"), true);
assert.equal(canTransitionTechnicalItem("request", "closed", "open"), false);

const db = new DatabaseSync(":memory:");
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE user_profiles(id TEXT PRIMARY KEY);
CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY);
CREATE TABLE projects(id TEXT PRIMARY KEY);
INSERT INTO user_profiles VALUES ('alice'),('bob');
INSERT INTO workspace_contexts VALUES ('workspace-a');
INSERT INTO projects VALUES ('project-a');`);
for (const statement of migration
  .split("--> statement-breakpoint")
  .map((value) => value.trim())
  .filter(Boolean))
  db.exec(statement);
db.exec(`INSERT INTO technical_contexts(id,workspace_id,project_id,name,created_by) VALUES ('context-a','workspace-a','project-a','Compatibilização','alice');
INSERT INTO technical_context_counters(technical_context_id,next_number,updated_at) VALUES ('context-a',1,CURRENT_TIMESTAMP);`);
const next = db.prepare(
  "UPDATE technical_context_counters SET next_number=next_number+1,updated_at=CURRENT_TIMESTAMP WHERE technical_context_id=? RETURNING next_number-1 sequence",
);
const insert = db.prepare(
  "INSERT INTO technical_items(id,technical_context_id,workspace_id,project_id,sequence,number,type,title,priority,status,resource_type,resource_id,resource_label,resource_version,idempotency_key,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
);
for (let index = 0; index < 32; index++) {
  const sequence = Number(next.get("context-a").sequence),
    number = `TEC-${String(sequence).padStart(3, "0")}`;
  insert.run(
    `item-${index}`,
    "context-a",
    "workspace-a",
    "project-a",
    sequence,
    number,
    "issue",
    `Item ${index}`,
    "normal",
    "open",
    "file_version",
    "version-12",
    "Modelo · V12",
    12,
    `request-${index}`,
    "alice",
  );
}
const numbers = db
  .prepare("SELECT number FROM technical_items ORDER BY sequence")
  .all();
assert.equal(numbers.length, 32);
assert.equal(new Set(numbers.map((row) => row.number)).size, 32);
assert.equal(numbers[0].number, "TEC-001");
assert.equal(numbers.at(-1).number, "TEC-032");
assert.throws(
  () =>
    insert.run(
      "duplicate",
      "context-a",
      "workspace-a",
      "project-a",
      99,
      "TEC-099",
      "issue",
      "Duplicado",
      "normal",
      "open",
      "project",
      "project-a",
      "Projeto",
      null,
      "request-0",
      "alice",
    ),
  /UNIQUE/,
);
assert.equal(
  db
    .prepare(
      "SELECT resource_version version FROM technical_items WHERE id='item-0'",
    )
    .get().version,
  12,
);
db.close();

console.log(
  "NEX-CON-30 contracts: migration, numbering, idempotency, lifecycle, references, authorization, search, activity, notifications and QA coverage OK",
);
