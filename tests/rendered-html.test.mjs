import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);

async function request(pathname = "/", init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${pathname}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: pathname.startsWith("/api/") ? "application/json" : "text/html" },
      ...init,
    }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the NEXACT Connect application shell", async () => {
  const response = await request();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>NEXACT Connect<\/title>/i);
  assert.match(html, /Centro de colaboração/);
  assert.match(html, /Seu trabalho, conectado/);
  assert.match(html, /Navegação principal/);
  assert.match(html, /Dashboard/);
  assert.match(html, /Projetos/);
  assert.match(html, /Configurações/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("server-renders product routes inside the shared shell", async () => {
  const [projects, settings, conversations, communities] = await Promise.all([
    request("/projects"),
    request("/settings"),
    request("/conversations"),
    request("/communities"),
  ]);
  assert.equal(projects.status, 200);
  assert.match(await projects.text(), /Organização técnica/);
  assert.equal(settings.status, 200);
  assert.match(await settings.text(), /Experiência pessoal/);
  assert.equal(conversations.status, 200);
  assert.match(await conversations.text(), /Conversas privadas/);
  assert.equal(communities.status, 200);
  const communityHtml = await communities.text();
  assert.match(communityHtml, /Rede profissional especializada/);
  assert.match(communityHtml, /Minhas Comunidades/);
  assert.match(communityHtml, /Privacidade por padrão/);
});

test("keeps Communities as an independent, private-by-default domain", async () => {
  const [schema, repository, membershipRepository, payload, migration, membershipMigration] = await Promise.all([
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/modules/communities/infrastructure/d1-community-repository.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/modules/communities/infrastructure/d1-community-membership-repository.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/modules/communities/api/community-payload.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0020_sleepy_eternity.sql", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0021_tricky_pyro.sql", import.meta.url), "utf8"),
  ]);
  assert.match(schema, /export const communities = sqliteTable/);
  assert.match(repository, /trustStatus: "normal"/);
  assert.match(repository, /ne\(communities\.visibility, "private"\)/);
  assert.doesNotMatch(payload, /ownerUserId:|tenantId:|trustStatus:/);
  assert.match(migration, /CREATE TABLE `communities`/);
  assert.match(migration, /uq_communities_slug/);
  assert.match(schema, /export const communityMemberships = sqliteTable/);
  assert.match(membershipRepository, /Invitation cannot override a community ban/);
  assert.match(membershipMigration, /CREATE TABLE `community_memberships`/);
  assert.match(membershipMigration, /CREATE TABLE `community_reports`/);
});

test("exposes versioned health and readiness endpoints", async () => {
  const health = await request("/api/v1/health");
  assert.equal(health.status, 200);
  const healthBody = await health.json();
  assert.equal(healthBody.data.status, "healthy");
  assert.equal(healthBody.data.service, "nexact-connect");
  assert.equal(typeof healthBody.meta.correlationId, "string");

  const ready = await request("/api/v1/ready");
  assert.equal(ready.status, 200);
  const readyBody = await ready.json();
  assert.equal(readyBody.data.status, "ready");
});

test("applies browser and API hardening headers", async () => {
  const page = await request("/");
  assert.match(page.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.equal(page.headers.get("x-frame-options"), "DENY");
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
  assert.equal(page.headers.get("referrer-policy"), "no-referrer");
  assert.match(page.headers.get("permissions-policy") ?? "", /camera=\(\)/);

  const health = await request("/api/v1/health");
  assert.match(health.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(health.headers.get("pragma"), "no-cache");
});

test("rejects cross-site mutations and oversized API payloads before business logic", async () => {
  const crossSite = await request("/api/v1/auth/session", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://attacker.example",
      "sec-fetch-site": "cross-site",
    },
    body: "{}",
  });
  assert.equal(crossSite.status, 403);
  assert.equal((await crossSite.json()).error.code, "FORBIDDEN");

  const oversized = await request("/api/v1/auth/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ padding: "x".repeat(65 * 1024) }),
  });
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).error.code, "PAYLOAD_TOO_LARGE");
});

test("removes every temporary starter surface", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(page, /_sites-preview|SkeletonPreview/);
  assert.doesNotMatch(layout, /codex-preview|Starter Project/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview", projectRoot)));
});

test("keeps private messaging contracts and migration versioned", async () => {
  const [repository, migration] = await Promise.all([
    readFile(new URL("../app/modules/conversations/infrastructure/d1-conversation-repository.ts", import.meta.url), "utf8"),
    readFile(new URL("../drizzle/0003_closed_nemesis.sql", import.meta.url), "utf8"),
  ]);
  assert.match(repository, /createDirect/);
  assert.match(repository, /message_revisions/);
  assert.match(repository, /last_read_at/);
  assert.match(migration, /CREATE TABLE `conversations`/);
  assert.match(migration, /CREATE TABLE `messages`/);
});
