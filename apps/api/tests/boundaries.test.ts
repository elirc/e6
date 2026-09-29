import assert from "node:assert/strict";
import test from "node:test";
import type { Server, Socket } from "socket.io";
import { createSeedState } from "../src/data/seed";
import { createMemoryStore } from "../src/data/store";
import { PresenceRegistry } from "../src/realtime/presence-registry";
import { registerSocketHandlers } from "../src/realtime/socket-server";
import { buildApp } from "../src/app";

function fixture() {
  const seed = createSeedState();
  const store = createMemoryStore(seed);
  const workspaceId = seed.workspaces[0].id;
  return { seed, store, workspaceId };
}

test("isolated stores support authorized CRUD and filter inbox data by recipient", () => {
  const { store, seed, workspaceId } = fixture();
  const other = createMemoryStore();
  const originalName = other.getWorkspace(workspaceId).name;
  store.updateWorkspaceSettings(workspaceId, { name: "Changed only here" });
  assert.equal(other.getWorkspace(workspaceId).name, originalName);
  const currentMember = store.getCurrentMemberId(workspaceId);
  const bootstrap = store.getWorkspaceBootstrap(workspaceId);
  assert.ok(bootstrap.inbox.notifications.length);
  assert.ok(seed.notifications.some((item) => item.memberId !== currentMember));
  assert.ok(bootstrap.inbox.notifications.every((item) => item.memberId === currentMember));
  assert.ok(bootstrap.inbox.preferences.every((item) => item.memberId === currentMember));
  const notification = bootstrap.inbox.notifications[0];
  store.updateNotification(workspaceId, notification.id, "read");
  assert.equal(store.getWorkspaceBootstrap(workspaceId).inbox.notifications.find((item) => item.id === notification.id)?.state, "read");
  const project = seed.projects.find((item) => item.workspaceId === workspaceId)!;
  const type = seed.issueTypes.find((item) => item.projectId === project.id)!;
  const status = seed.statuses.find((item) => item.issueTypeId === type.id)!;
  const created = store.createIssue(workspaceId, { projectId: project.id, issueTypeId: type.id, statusId: status.id, title: "New issue", summary: "Synthetic fixture", priority: "medium", labelIds: [] });
  store.updateIssue(workspaceId, created.id, { title: "Edited issue" });
  assert.equal(store.listIssues(workspaceId).find((item) => item.id === created.id)?.title, "Edited issue");
  assert.ok(!other.listIssues(workspaceId).some((item) => item.id === created.id));
});

test("issue update rejects nonmembers and mismatched issue-type status before mutation", () => {
  const { store, seed, workspaceId } = fixture();
  const issue = seed.issues.find((item) => item.workspaceId === workspaceId)!;
  const before = structuredClone(seed);
  const wrongStatus = { ...seed.statuses[0], id: "wrong-type-status", workspaceId, issueTypeId: "different-type" };
  seed.statuses.push(wrongStatus);
  assert.throws(() => store.updateIssue(workspaceId, issue.id, { title: "Should not change", statusId: wrongStatus.id }), /Status not found/);
  assert.deepEqual(issue, before.issues.find((item) => item.id === issue.id));
  seed.currentUserId = "outsider";
  assert.throws(() => store.updateIssue(workspaceId, issue.id, { title: "Unauthorized" }), /access denied/);
  assert.deepEqual(issue, before.issues.find((item) => item.id === issue.id));
  assert.deepEqual(seed.actionItems, before.actionItems);
});

class FakeSocket {
  handlers = new Map<string, (...args: unknown[]) => unknown>();
  emitted: Array<{ event: string; payload: unknown }> = [];
  joined: string[] = [];
  constructor(readonly id: string) {}
  on(event: string, fn: (...args: unknown[]) => unknown) { this.handlers.set(event, fn); return this; }
  emit(event: string, payload: unknown) { this.emitted.push({ event, payload }); return this; }
  async join(room: string) { this.joined.push(room); }
  async trigger(event: string, ...args: unknown[]) { const fn = this.handlers.get(event); assert.ok(fn); await fn(...args); }
}

test("registered handlers bind identity, reject malformed payloads and broadcast empty disconnect state", async () => {
  const { store, seed, workspaceId } = fixture();
  const document = seed.documents.find((item) => item.workspaceId === workspaceId)!;
  assert.ok(document);
  const broadcasts: Array<{ room: string; event: string; payload: unknown }> = [];
  const io = { to: (room: string) => ({ emit: (event: string, payload: unknown) => { broadcasts.push({ room, event, payload }); } }) };
  const registry = new PresenceRegistry();
  const a = new FakeSocket("a"); const b = new FakeSocket("b");
  for (const socket of [a, b]) registerSocketHandlers(io as unknown as Pick<Server, "to">, socket as unknown as Socket, store, registry);
  await a.trigger("workspace:join", null, "not-a-callback");
  assert.deepEqual(a.joined, []);
  await a.trigger("workspace:join", { workspaceId }, "not-a-callback");
  assert.deepEqual(a.joined, [`workspace:${workspaceId}`]);
  await a.trigger("chat:send", null, {});
  await a.trigger("doc:presence", { workspaceId, documentId: document.id, memberId: "spoofed", cursor: { x: 1, y: 2 } });
  const entries = broadcasts.at(-1)?.payload as Array<{ memberId: string }>;
  assert.equal(entries.length, 1);
  assert.equal(entries[0].memberId, store.getCurrentMemberId(workspaceId));
  const count = broadcasts.length;
  await a.trigger("doc:presence", { workspaceId, documentId: "foreign-document" });
  await a.trigger("doc:presence", { workspaceId, documentId: document.id, cursor: { x: "invalid", y: 1 } });
  assert.equal(broadcasts.length, count);
  assert.equal(a.emitted.filter((item) => item.event === "doc:error").length, 2);
  await b.trigger("doc:presence", { workspaceId, documentId: document.id });
  await a.trigger("disconnect");
  assert.equal((broadcasts.at(-1)?.payload as unknown[]).length, 1);
  await b.trigger("disconnect");
  assert.deepEqual(broadcasts.at(-1), { room: `workspace:${workspaceId}`, event: "doc:presence", payload: [] });
});

test("Fastify returns useful client errors from real guarded store routes", async () => {
  const app = await buildApp();
  try {
    const workspaceId = createSeedState().workspaces[0].id;
    const allowed = await app.inject({ method: "GET", url: `/api/workspaces/${workspaceId}/bootstrap` });
    assert.equal(allowed.statusCode, 200);
    assert.ok(allowed.json().workspace.id);
    const denied = await app.inject({ method: "GET", url: "/api/workspaces/unknown-workspace/bootstrap" });
    assert.equal(denied.statusCode, 403);
    const missing = await app.inject({ method: "PATCH", url: `/api/workspaces/${workspaceId}/tracker/issues/unknown-issue`, payload: { title: "No mutation" } });
    assert.equal(missing.statusCode, 404);
    assert.equal(missing.json().message, "Issue not found");
  } finally {
    await app.close();
  }
});
