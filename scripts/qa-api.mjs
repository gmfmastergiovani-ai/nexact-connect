import assert from "node:assert/strict";

const base = process.env.NEXACT_BASE_URL ?? "http://localhost:3000";
const makeClient = (subject, name, email) => {
  let cookie = "";
  async function call(path, init = {}) {
    const headers = { "content-type": "application/json", ...init.headers };
    if (cookie) headers.cookie = cookie;
    const response = await fetch(`${base}${path}`, { ...init, headers });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const body = await response.json();
    if (!response.ok) throw new Error(`${response.status} ${path}: ${JSON.stringify(body)}`);
    assert.equal(body.meta.correlationId, response.headers.get("x-correlation-id"));
    return body.data;
  }
  return { call, login: () => call("/api/v1/auth/session", { method: "POST", headers: {
    "x-nexact-development-subject": subject, "x-nexact-development-name": name, "x-nexact-development-email": email,
  }, body: JSON.stringify({ device: { fingerprint: `qa-${subject}`, platform: "web", clientName: "Automated QA" } }) }) };
};

const suffix = Date.now();
const alice = makeClient(`qa-alice-${suffix}`, "QA Alice", `alice-${suffix}@nexact.local`);
const bob = makeClient(`qa-bob-${suffix}`, "QA Bob", `bob-${suffix}@nexact.local`);
const aliceSession = await alice.login();
const bobSession = await bob.login();
assert.ok(aliceSession.session.userId && bobSession.session.userId);

const users = await alice.call(`/api/v1/users?query=${suffix}`);
const bobUser = users.users.find((user) => user.email === `bob-${suffix}@nexact.local`);
assert.ok(bobUser);
const direct = await alice.call("/api/v1/conversations", { method: "POST", body: JSON.stringify({ participantUserId: bobUser.id }) });
const sent = await alice.call(`/api/v1/conversations/${direct.conversationId}/messages`, { method: "POST", body: JSON.stringify({ body: `hardening-${suffix}` }) });
assert.equal(sent.message.body, `hardening-${suffix}`);
const inbox = await bob.call(`/api/v1/conversations/${direct.conversationId}/messages`);
assert.ok(inbox.messages.some((message) => message.id === sent.message.id));
await bob.call(`/api/v1/conversations/${direct.conversationId}/read`, { method: "POST", body: JSON.stringify({ messageId: sent.message.id }) });
const edited = await alice.call(`/api/v1/messages/${sent.message.id}`, { method: "PATCH", body: JSON.stringify({ body: `edited-${suffix}` }) });
assert.equal(edited.message.version, 2);
const search = await alice.call(`/api/v1/messages/search?q=edited-${suffix}`);
assert.ok(search.results.some((message) => message.id === sent.message.id));
await alice.call(`/api/v1/messages/${sent.message.id}`, { method: "DELETE" });

const project = await alice.call("/api/v1/projects", { method: "POST", body: JSON.stringify({ name: `QA ${suffix}`, description: "hardening", visibility: "private" }) });
assert.ok(project.project.id);
const profile = await alice.call("/api/v1/me/profile");
assert.ok(profile.profile);
console.log("API QA: identity, correlation, projects, profiles and complete DM lifecycle OK");
