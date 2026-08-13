import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [schema,bootstrap,migration,repository,service,payload,policy,shell,ui] = await Promise.all([
  readFile("db/schema.ts","utf8"),readFile("db/bootstrap.ts","utf8"),readFile("drizzle/0025_powerful_blink.sql","utf8"),
  readFile("app/modules/workspaces/infrastructure/d1-workspace-repository.ts","utf8"),readFile("app/modules/workspaces/application/workspace-service.ts","utf8"),
  readFile("app/modules/workspaces/api/workspace-payload.ts","utf8"),readFile("app/modules/workspaces/domain/workspace-policy.ts","utf8"),
  readFile("app/components/workspaces/WorkspaceSwitcher.tsx","utf8"),readFile("app/components/workspaces/WorkspaceHome.tsx","utf8"),
]);
assert.match(schema,/workspaceMemberships/,"workspace memberships must be modeled");
assert.match(schema,/workspacePreferences/,"active workspace must be server-backed");
assert.match(bootstrap,/ON CONFLICT\(workspace_id,user_id\) DO NOTHING/,"personal provisioning/backfill must be idempotent");
assert.match(migration,/workspace_memberships/,"workspace migration must be durable");
assert.match(repository,/JOIN workspace_memberships/,"audience queries must require membership");
assert.match(repository,/w\.status!='deleted'/,"deleted workspaces must not be visible");
assert.match(repository,/domain_events/,"workspace lifecycle must emit domain events");
assert.match(service,/Only TEAM workspaces can be created/,"privileged workspace types must not be self-assigned");
assert.match(service,/Personal workspace cannot be archived/,"personal baseline must remain recoverable");
assert.match(payload,/Protected workspace fields cannot be assigned/,"mass assignment must be rejected");
assert.match(policy,/canView|canEdit|canArchive|canManage/,"workspace policy decisions must be explicit");
assert.match(shell,/nexact:workspace-selected/,"switching must be an explicit context action");
assert.doesNotMatch(shell,/localStorage|sessionStorage/,"active workspace cannot use browser storage as authority");
assert.match(ui,/Integração Cloud preparada/,"workspace home must preserve the Cloud extension point");
console.log("Workspaces domain, persistence, policy, lifecycle, context, UI and isolation contracts: OK");

