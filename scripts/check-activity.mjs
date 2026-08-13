import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read=path=>readFileSync(path,"utf8");
const service=read("app/modules/activity/infrastructure/d1-activity-service.ts"),domain=read("app/modules/activity/domain/activity.ts"),route=read("app/api/v1/activity/route.ts"),center=read("app/api/v1/work-center/route.ts"),migration=read("drizzle/0029_freezing_cerebro.sql");
assert.match(service,/projectAllowed/);assert.match(service,/allowedProjects/);assert.match(service,/messageBuckets/);assert.match(service,/safeData/);assert.match(service,/Promise\.all/);assert.match(service,/status:"unavailable"/);
assert.doesNotMatch(route,/export const POST/);assert.match(route,/enforceRateLimit/);assert.match(center,/enforceRateLimit/);
assert.match(domain,/WorkEventContract/);assert.match(domain,/work\.session\.started/);assert.match(domain,/live-view/);assert.doesNotMatch(domain,/cpu|mouse|keyboard|idle/i);
const db=new DatabaseSync(":memory:");db.exec("PRAGMA foreign_keys=ON; CREATE TABLE user_profiles(id TEXT PRIMARY KEY); CREATE TABLE workspace_contexts(id TEXT PRIMARY KEY); INSERT INTO user_profiles VALUES('u'); INSERT INTO workspace_contexts VALUES('w');");for(const statement of migration.split("--> statement-breakpoint").map(value=>value.trim()).filter(Boolean))db.exec(statement);
db.prepare("INSERT INTO user_recent_resources VALUES(?,?,?,?,?,?)").run("a","u","w","project","p","2026-01-01T00:00:00Z");assert.throws(()=>db.prepare("INSERT INTO user_recent_resources VALUES(?,?,?,?,?,?)").run("b","u","w","project","p","2026-01-02T00:00:00Z"));
console.log("NEX-CON-29 activity, authorization, event-injection, minimal metadata, partial-failure and Work Intelligence contracts: OK");
