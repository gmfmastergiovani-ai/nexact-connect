import assert from "node:assert/strict";
import test from "node:test";
import {
  COMMUNITY_TRUST_STATUSES,
  canArchiveCommunity,
  canDiscoverCommunity,
  canEditCommunity,
  canViewCommunity,
  createCommunitySlug,
  isReservedCommunityName,
  isSafeCommunitySlug,
} from "../app/modules/communities/domain/community.ts";
import { createCommunityPayload, updateCommunityPayload } from "../app/modules/communities/api/community-payload.ts";
import { capabilitiesFor, canManageTargetRole, canTransitionMembership, hasCommunityCapability } from "../app/modules/communities/domain/membership.ts";

const base = {
  id: "b5dc12cf-95d2-452d-9b35-4c53ef6ff608",
  ownerUserId: "user-a",
  contextType: "user",
  contextId: "user-a",
  tenantId: null,
  name: "Estruturas de Concreto",
  slug: "estruturas-de-concreto",
  description: "Conhecimento técnico",
  categoryId: "engineering",
  language: "pt-BR",
  visibility: "private",
  lifecycleStatus: "active",
  trustStatus: "normal",
  avatarFileId: null,
  bannerFileId: null,
  rulesSummary: "",
  metadata: {},
  platformManaged: false,
  version: 1,
  createdAt: "2026-08-11T00:00:00.000Z",
  updatedAt: "2026-08-11T00:00:00.000Z",
  archivedAt: null,
};

test("trust levels are explicit, exclusive and ordered from standard to official", () => {
  assert.deepEqual(COMMUNITY_TRUST_STATUSES, ["normal", "verified", "official"]);
});

test("blocks normalized reserved identities and anti-impersonation variants", () => {
  for (const name of ["NEXACT", "NËXACT 0ficial", "Nexact CAD Oficial", "CAD Connect", "Suporte NEXACT", "Administração NEXACT"]) {
    assert.equal(isReservedCommunityName(name), true, name);
  }
  assert.equal(isReservedCommunityName("Estruturas de Concreto Brasil"), false);
});

test("creates bounded friendly slugs without path manipulation", () => {
  assert.equal(createCommunitySlug("Topografia e Georreferenciamento"), "topografia-e-georreferenciamento");
  assert.equal(createCommunitySlug("../admin"), "community-admin");
  assert.equal(createCommunitySlug("CAD Connect"), "community-cad-connect");
  assert.equal(isSafeCommunitySlug("topografia-e-georreferenciamento"), true);
  for (const slug of ["../private", "private/hidden", "%2e%2e", "UPPER", "-invalid"]) assert.equal(isSafeCommunitySlug(slug), false, slug);
});

test("private communities cannot be discovered or viewed by another user even with identifiers", () => {
  assert.equal(canViewCommunity(base, "user-b"), false, "UUID access must be denied");
  assert.equal(canDiscoverCommunity(base, "user-b"), false, "slug/list/search discovery must be denied");
  assert.equal(canEditCommunity(base, "user-b"), false);
  assert.equal(canArchiveCommunity(base, "user-b"), false);
  assert.equal(canViewCommunity(base, "user-a"), true);
});

test("lifecycle and visibility decisions are deny-by-default", () => {
  assert.equal(canViewCommunity({ ...base, visibility: "public" }, "user-b"), true);
  assert.equal(canViewCommunity({ ...base, visibility: "restricted" }, "user-b"), true);
  assert.equal(canViewCommunity({ ...base, visibility: "public", lifecycleStatus: "archived" }, "user-b"), false);
  assert.equal(canViewCommunity({ ...base, lifecycleStatus: "archived" }, "user-a"), true);
  assert.equal(canEditCommunity({ ...base, lifecycleStatus: "archived" }, "user-a"), false);
});

test("public payloads strip sensitive mass-assignment fields", () => {
  const created = createCommunityPayload({ name: "Comunidade Segura", visibility: "public", ownerId: "user-b", tenantId: "tenant-b", official: true, verified: true, platformManaged: true, lifecycleStatus: "active" });
  assert.deepEqual(created, { name: "Comunidade Segura", visibility: "public" });
  const updated = updateCommunityPayload({ description: "Atualizada", ownerUserId: "user-b", trustStatus: "official", archivedAt: "now" });
  assert.deepEqual(updated, { description: "Atualizada" });
});

test("membership state machine denies arbitrary transitions and protects bans", () => {
  assert.equal(canTransitionMembership("pending", "active"), true);
  assert.equal(canTransitionMembership("active", "suspended"), true);
  assert.equal(canTransitionMembership("suspended", "active"), true);
  assert.equal(canTransitionMembership("banned", "active"), false);
  assert.equal(canTransitionMembership("active", "invited"), false);
});

test("capabilities are explicit and denied outside active membership", () => {
  assert.equal(hasCommunityCapability({ role: "member", status: "active" }, "community.report.create"), true);
  assert.equal(hasCommunityCapability({ role: "member", status: "active" }, "community.members.ban"), false);
  assert.equal(capabilitiesFor("owner", "suspended").length, 0);
  assert.equal(capabilitiesFor("moderator", "active").includes("community.members.suspend"), true);
  assert.equal(capabilitiesFor("member", "active").includes("community.message.create"), true);
  assert.equal(capabilitiesFor("member", "active").includes("community.channel.manage"), false);
  assert.equal(capabilitiesFor("moderator", "active").includes("community.content.moderate"), true);
});

test("owner and privileged roles cannot be captured through role changes", () => {
  assert.equal(canManageTargetRole("administrator", "owner"), false);
  assert.equal(canManageTargetRole("administrator", "member", "owner"), false);
  assert.equal(canManageTargetRole("administrator", "member", "administrator"), false);
  assert.equal(canManageTargetRole("moderator", "member", "administrator"), false);
  assert.equal(canManageTargetRole("owner", "member", "administrator"), true);
});
