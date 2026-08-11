import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [repository, membershipRepository, membershipDomain, payload, search, bootstrap, route, migration, membershipMigration, contentService, contentMigration, fileRepository, directoryService, directoryMigration, trustService, trustMigration, communitiesUi] = await Promise.all([
  readFile("app/modules/communities/infrastructure/d1-community-repository.ts", "utf8"),
  readFile("app/modules/communities/infrastructure/d1-community-membership-repository.ts", "utf8"),
  readFile("app/modules/communities/domain/membership.ts", "utf8"),
  readFile("app/modules/communities/api/community-payload.ts", "utf8"),
  readFile("app/modules/search/infrastructure/database-search-providers.ts", "utf8"),
  readFile("db/bootstrap.ts", "utf8"),
  readFile("app/api/v1/communities/route.ts", "utf8"),
  readFile("drizzle/0020_sleepy_eternity.sql", "utf8"),
  readFile("drizzle/0021_tricky_pyro.sql", "utf8"),
  readFile("app/modules/communities/infrastructure/community-content-service.ts", "utf8"),
  readFile("drizzle/0022_old_ikaris.sql", "utf8"),
  readFile("app/modules/files/infrastructure/d1-file-repository.ts", "utf8"),
  readFile("app/modules/communities/infrastructure/community-directory-service.ts", "utf8"),
  readFile("drizzle/0023_robust_shadowcat.sql", "utf8"),
  readFile("app/modules/communities/infrastructure/community-trust-service.ts", "utf8"),
  readFile("drizzle/0024_true_living_tribunal.sql", "utf8"),
  readFile("app/components/communities/CommunitiesPage.tsx", "utf8"),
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
assert.match(membershipRepository, /hasCommunityCapability/, "membership authorization must use explicit capabilities");
assert.match(membershipRepository, /Target role is protected/, "owner and privileged roles must be protected");
assert.match(membershipRepository, /Invitation cannot override a community ban/, "invitations must not bypass bans");
assert.match(membershipDomain, /const TRANSITIONS/, "membership must use an explicit state machine");
assert.match(membershipMigration, /uq_community_memberships_community_user/, "membership uniqueness must be enforced in D1");
assert.match(membershipMigration, /community_moderation_history/, "moderation history must be durable");
assert.match(membershipMigration, /community_reports/, "reports must be durable");
assert.match(contentService, /community\.channel\.view/, "community content must require server-side capabilities");
assert.match(contentService, /community\.content\.moderate/, "community moderation must be explicit");
assert.match(contentService, /ACTIVE_CONTENT/, "community content must reject active-content payloads");
assert.match(contentService, /Repeated content was blocked/, "community content must include deterministic anti-spam");
assert.match(contentMigration, /community_channels/, "channels must be durable");
assert.match(contentMigration, /community_discussions/, "discussions must be durable");
assert.match(contentMigration, /community-general-/, "default channel backfill must be idempotent");
assert.match(fileRepository, /community_discussion/, "Cloud authorization must understand community content contexts");
assert.match(search, /community_content/, "Search must include authorized community content");
assert.match(directoryService, /c\.lifecycle_status='active'/, "directory must filter lifecycle before ranking");
assert.match(directoryService, /COALESCE\(m\.status,'none'\)<>'banned'/, "directory must hide communities from banned users");
assert.match(directoryService, /platform_admin_assignments/, "taxonomy mutation must require trusted platform administration");
assert.doesNotMatch(directoryService, /embedding|vector|profileBehavior/i, "directory relevance must not introduce AI or hidden profiling");
assert.match(directoryMigration, /community_categories/, "managed taxonomy must be durable");
assert.match(directoryMigration, /community_directory_stats/, "directory counts must use an aggregate projection");
assert.match(directoryMigration, /PRAGMA optimize/, "directory indexes must be optimized after migration");
assert.match(trustService, /platform_admin_assignments/, "trust changes must require global administration");
assert.match(trustService, /previous.*trustStatus.*next.*trustStatus/s, "trust audit must preserve before and after state");
assert.match(trustService, /community_trust_metrics/, "trust operations must emit aggregate metrics");
assert.match(trustMigration, /community_verification_records/, "verification and revocation history must be durable");
assert.match(trustMigration, /community_institutional_identities/, "institutional ownership must be explicit");
assert.match(bootstrap, /'cad-connect'/, "CAD Connect must be provisioned from trusted bootstrap");
assert.match(bootstrap, /ON CONFLICT\(community_id,slug\) DO NOTHING/, "official channel provisioning must be idempotent");
assert.match(communitiesUi, /Oficial NEXACT/, "official badge must use an unambiguous label");
assert.match(communitiesUi, /Organização verificada/, "verified badge must differ from official");
console.log("Communities privacy, membership, content, directory, trust, official provisioning, taxonomy, Cloud, persistence and search contracts: OK");
