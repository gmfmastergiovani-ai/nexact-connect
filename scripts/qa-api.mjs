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
    const headers = { ...init.headers };
    if (!(init.body instanceof FormData)) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    const response = await fetch(`${base}${path}`, { ...init, headers });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const body = response.headers.get("content-type")?.includes("application/json") ? await response.json() : await response.text();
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
const bobInitialNotifications = await bob.call("/api/v1/notifications");
const messageNotification = bobInitialNotifications.items.find((item) => item.type === "MessageCreated" && item.contextId === direct.conversationId);
assert.ok(messageNotification);
assert.equal((await alice.call("/api/v1/notifications")).items.some((item) => item.type === "MessageCreated" && item.contextId === direct.conversationId), false);
await bob.call(`/api/v1/notifications/${messageNotification.id}/read`, { method: "PATCH" });
assert.ok((await bob.call("/api/v1/notifications")).items.find((item) => item.id === messageNotification.id).readAt);
const preferences = await bob.call("/api/v1/me/notification-preferences");
assert.equal(preferences.preferences.messages, true);
await bob.call("/api/v1/me/notification-preferences", { method: "PUT", body: JSON.stringify({ messages: false }) });
const mutedCount = (await bob.call("/api/v1/notifications")).items.filter((item) => item.type === "MessageCreated" && item.contextId === direct.conversationId).length;
const muted = await alice.call(`/api/v1/conversations/${direct.conversationId}/messages`, { method: "POST", body: JSON.stringify({ body: `muted-${suffix}` }) });
assert.ok(muted.message.id);
assert.equal((await bob.call("/api/v1/notifications")).items.filter((item) => item.type === "MessageCreated" && item.contextId === direct.conversationId).length, mutedCount);
await bob.call("/api/v1/me/notification-preferences", { method: "PUT", body: JSON.stringify({ messages: true }) });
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
assert.ok((await bob.call("/api/v1/notifications")).items.some((item) => item.type === "GroupInviteCreated" && item.contextId === groupId));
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

const uploadForm = new FormData();
uploadForm.set("contextType", "group");
uploadForm.set("contextId", groupId);
uploadForm.set("file", new File([`arquivo-${suffix}`], `evidencia-${suffix}.txt`, { type: "text/plain" }));
const uploaded = await alice.call("/api/v1/files", { method: "POST", body: uploadForm });
assert.equal(uploaded.file.contextId, groupId);
assert.ok((await bob.call("/api/v1/notifications")).items.some((item) => item.type === "FileShared" && item.contextId === groupId));
const bobFiles = await bob.call(`/api/v1/files?contextType=group&contextId=${groupId}`);
assert.ok(bobFiles.files.some((item) => item.id === uploaded.file.id));
const bobDownload = await bob.raw(`/api/v1/files/${uploaded.file.id}/content`);
assert.equal(bobDownload.response.status, 200);
assert.equal(bobDownload.body, `arquivo-${suffix}`);
const outsiderFile = await outsider.raw(`/api/v1/files/${uploaded.file.id}`);
assert.equal(outsiderFile.response.status, 404);
const invalidForm = new FormData();
invalidForm.set("contextType", "group"); invalidForm.set("contextId", groupId);
invalidForm.set("file", new File(["MZ"], "malware.exe", { type: "application/octet-stream" }));
const invalidUpload = await alice.raw("/api/v1/files", { method: "POST", body: invalidForm });
assert.equal(invalidUpload.response.status, 400);
await alice.call(`/api/v1/files/${uploaded.file.id}`, { method: "DELETE" });
const deletedDownload = await bob.raw(`/api/v1/files/${uploaded.file.id}/content`);
assert.equal(deletedDownload.response.status, 404);
const outsiderNotifications = await outsider.call("/api/v1/notifications");
assert.ok(outsiderNotifications.items.some((item) => item.type === "GroupInviteCreated" && item.contextId === groupId));
assert.equal(outsiderNotifications.items.some((item) => ["MessageCreated", "FileShared"].includes(item.type) && item.contextId === groupId), false);
await bob.call("/api/v1/notifications/read-all", { method: "POST" });
assert.equal((await bob.call("/api/v1/notifications/unread-count")).unreadCount, 0);
const bobNotifications = await bob.call("/api/v1/notifications");
assert.equal(new Set(bobNotifications.items.map((item) => item.id)).size, bobNotifications.items.length);
console.log("API QA: identity, DMs, groups, secure files, notifications, preferences, idempotency and isolation OK");
