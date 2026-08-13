import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [access,group,search,teamRoute,workspaceUi,projectUi,qa,activity,workIntelligence] = await Promise.all([
  readFile("app/modules/access/infrastructure/d1-access-service.ts","utf8"),
  readFile("app/modules/groups/infrastructure/d1-group-repository.ts","utf8"),
  readFile("app/modules/search/infrastructure/database-search-providers.ts","utf8"),
  readFile("app/api/v1/workspaces/[workspaceId]/teams/[teamId]/route.ts","utf8"),
  readFile("app/components/workspaces/WorkspaceAccessPanel.tsx","utf8"),
  readFile("app/components/projects/ProjectAccessPanel.tsx","utf8"),
  readFile("scripts/qa-api.mjs","utf8"),
  readFile("app/modules/activity/domain/activity.ts","utf8"),
  readFile("docs/architecture/WORK-INTELLIGENCE-CONTRACT.md","utf8"),
]);

assert.match(access,/reconcileProjectContext/,"project context revocation must be centralized");
assert.match(access,/group_memberships SET status='removed'/,"revocation must cover the project-managed group");
assert.match(access,/updateTeam|archiveTeam/,"Team lifecycle must include edit and archive");
assert.match(group,/assertIndependentGroup/,"project-managed groups must reject generic membership mutations");
assert.match(group,/pm\.expires_at IS NULL OR pm\.expires_at>CURRENT_TIMESTAMP/,"group reads must reject expired direct grants");
assert.match(search,/pm\.expires_at IS NULL OR pm\.expires_at>CURRENT_TIMESTAMP/,"Search must reject expired direct grants");
assert.match(teamRoute,/workspace\.team\.update|workspace\.team\.archive/,"Team lifecycle endpoints must have dedicated rate limits");
assert.match(workspaceUi,/window\.confirm/,"destructive Workspace and Team actions must be confirmed");
assert.match(projectUi,/window\.confirm/,"Project access revocation must be confirmed");
assert.match(qa,/direct access must survive team unlink/);
assert.match(qa,/team access must survive direct-grant removal/);
assert.match(qa,/groups\/\$\{projectContextA\.context\.groupId\}/);
assert.doesNotMatch(activity,/cpu|mouse|keyboard|idle/i,"Activity cannot encode covert productivity surveillance");
assert.match(workIntelligence,/tempo de sessão, atividade relevante e produção\/entrega são dimensões distintas/i);
assert.match(workIntelligence,/sem gravação contínua por padrão/);

console.log("NEX-CON-29A Phase 05 hardening contracts: Team lifecycle, multi-origin revocation, managed Project Group, Search expiry and privacy boundaries OK");
