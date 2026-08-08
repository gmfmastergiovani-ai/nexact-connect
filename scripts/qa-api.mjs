import assert from "node:assert/strict";

const base = process.env.NEXACT_BASE_URL ?? "http://localhost:3000";
const makeClient = (subject, name, email) => {
  let cookie = "";
  async function call(path, init = {}) {
    const { response, body } = await raw(path, init);
    if (!response.ok) throw new Error(`${response.status} ${path}: ${JSON.stringify(body)}`);
    assert.equal(body.meta.correlationId, response.headers.get("x-correlation-id"));
    return body.data;
  }
  async function raw(path, init = {}) {
    const headers = { "content-type": "application/json", ...init.headers };
    if (cookie) headers.cookie = cookie;
    const response = await fetch(`${base}${path}`, { ...init, headers });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const body = await response.json();
    return { response, body };
  }
  return { call, raw, login: () => call("/api/v1/auth/session", { method: "POST", headers: {
    "x-nexact-development-subject": subject, "x-nexact-development-name": name, "x-nexact-development-email": email,
  }, body: JSON.stringify({ device: { fingerprint: `qa-${subject}`, platform: "web", clientName: "Automated QA" } }) }) };
};

const suffix = Date.now();
const alice = makeClient(`qa-alice-${suffix}`, "QA Alice", `alice-${suffix}@nexact.local`);
const bob = makeClient(`qa-bob-${suffix}`, "QA Bob", `bob-${suffix}@nexact.local`);
const outsider = makeClient(`qa-outsider-${suffix}`, "QA Outsider", `outsider-${suffix}@nexact.local`);
const aliceSession = await alice.login();
const bobSession = await bob.login();
await outsider.login();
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

const groupCreated = await alice.call("/api/v1/groups", { method: "POST", body: JSON.stringify({ name: `Grupo QA ${suffix}`, description: "Teste de isolamento", privacy: "private" }) });
const groupId = groupCreated.group.id;
const groupConversationId = groupCreated.group.conversationId;
const updatedGroup = await alice.call(`/api/v1/groups/${groupId}`, { method: "PATCH", body: JSON.stringify({ name: `Grupo QA Atualizado ${suffix}` }) });
assert.match(updatedGroup.group.name, /Atualizado/);
await alice.call(`/api/v1/groups/${groupId}/invitations`, { method: "POST", body: JSON.stringify({ inviteeUserId: bobUser.id, role: "member" }) });
const pending = await bob.call("/api/v1/groups/invitations");
const invitation = pending.invitations.find((item) => item.groupId === groupId);
assert.ok(invitation);
await bob.call(`/api/v1/groups/invitations/${invitation.id}`, { method: "PATCH", body: JSON.stringify({ decision: "accepted" }) });
await alice.call(`/api/v1/groups/${groupId}/members/${bobUser.id}`, { method: "PATCH", body: JSON.stringify({ role: "moderator" }) });
const groupMessage = await alice.call(`/api/v1/conversations/${groupConversationId}/messages`, { method: "POST", body: JSON.stringify({ body: `grupo-${suffix}` }) });
const bobGroupMessages = await bob.call(`/api/v1/conversations/${groupConversationId}/messages`);
assert.ok(bobGroupMessages.messages.some((message) => message.id === groupMessage.message.id));
const outsiderGroup = await outsider.raw(`/api/v1/groups/${groupId}`);
assert.equal(outsiderGroup.response.status, 404);
const outsiderMessages = await outsider.raw(`/api/v1/conversations/${groupConversationId}/messages`);
assert.equal(outsiderMessages.response.status, 403);
const outsiderUser = users.users.find((user) => user.email === `outsider-${suffix}@nexact.local`);
assert.ok(outsiderUser);
const cancelledInvite = await alice.call(`/api/v1/groups/${groupId}/invitations`, { method: "POST", body: JSON.stringify({ inviteeUserId: outsiderUser.id, role: "guest" }) });
await alice.call(`/api/v1/groups/invitations/${cancelledInvite.invitation.id}`, { method: "DELETE" });
console.log("API QA: identity, projects, profiles, complete DM lifecycle, group roles, invitations and isolation OK");
