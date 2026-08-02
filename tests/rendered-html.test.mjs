import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);

async function request(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${pathname}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: pathname.startsWith("/api/") ? "application/json" : "text/html" },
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
  const [projects, settings, conversations] = await Promise.all([
    request("/projects"),
    request("/settings"),
    request("/conversations"),
  ]);
  assert.equal(projects.status, 200);
  assert.match(await projects.text(), /Organização técnica/);
  assert.equal(settings.status, 200);
  assert.match(await settings.text(), /Experiência pessoal/);
  assert.equal(conversations.status, 200);
  assert.match(await conversations.text(), /Conversas privadas/);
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
