import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [repository, payload, search, bootstrap, route, migration] = await Promise.all([
  readFile("app/modules/communities/infrastructure/d1-community-repository.ts", "utf8"),
  readFile("app/modules/communities/api/community-payload.ts", "utf8"),
  readFile("app/modules/search/infrastructure/database-search-providers.ts", "utf8"),
  readFile("db/bootstrap.ts", "utf8"),
  readFile("app/api/v1/communities/route.ts", "utf8"),
  readFile("drizzle/0020_sleepy_eternity.sql", "utf8"),
]);

assert.match(repository, /ne\(communities\.visibility, "private"\)/, "authorized repository queries must hide private communities");
assert.match(repository, /eq\(communities\.ownerUserId, userId\)/, "owner scope must come from authenticated context");
assert.match(repository, /trustStatus: "normal"/, "new communities must never self-assign trust status");
assert.match(repository, /platformManaged: false/, "new communities must never self-assign platform control");
assert.doesNotMatch(payload, /ownerUserId:|tenantId:|trustStatus:|platformManaged:/, "public DTO whitelist contains a sensitive field");
assert.match(search, /c\.visibility IN \('public','restricted'\)/, "search must explicitly scope discoverable communities");
assert.match(search, /c\.owner_user_id=\?/, "search must preserve the owner's private discovery");
assert.match(route, /enforceRateLimit/, "community creation and listing must be rate limited");
assert.match(bootstrap, /CREATE TABLE IF NOT EXISTS communities/, "runtime bootstrap must include Communities");
assert.match(migration, /CREATE UNIQUE INDEX `uq_communities_slug`/, "slug uniqueness must be enforced in D1");
console.log("Communities privacy, mass-assignment, persistence and search contracts: OK");

