import assert from "node:assert/strict";
import test from "node:test";
import { createSeedState } from "../src/data/seed";
import { createMemoryStore } from "../src/data/store";
import { PresenceRegistry } from "../src/realtime/presence-registry";

test("workspace settings require owner or maintainer membership", () => {
  const seed = createSeedState();
  seed.currentUserId = "user_arun";
  const store = createMemoryStore(seed);
  const workspaceId = seed.workspaces[0].id;
  assert.throws(() => store.updateWorkspaceSettings(workspaceId, { name: "Nope" }), /permission denied/);
});

test("tracker creation rejects every invalid relation before mutation", () => {
  const seed = createSeedState();
  const store = createMemoryStore(seed);
  const workspaceId = seed.workspaces[0].id;
  const before = store.listIssues(workspaceId).length;
  const invalid = [
    [{ projectId: "project_missing", issueTypeId: "issue_type_feature", statusId: "status_todo", labelIds: [] }, /Project not found/],
    [{ projectId: "project_crm", issueTypeId: "issue_type_feature", statusId: "status_todo", labelIds: [] }, /Issue type not found/],
    [{ projectId: "project_launchpad", issueTypeId: "issue_type_feature", statusId: "status_missing", labelIds: [] }, /Status not found/],
    [{ projectId: "project_launchpad", issueTypeId: "issue_type_feature", statusId: "status_todo", assigneeMemberId: "member_foreign", labelIds: [] }, /Assignee not found/],
    [{ projectId: "project_launchpad", issueTypeId: "issue_type_feature", statusId: "status_todo", labelIds: ["label_foreign"] }, /Label not found/]
  ];
  for (const [refs, error] of invalid) assert.throws(() => store.createIssue(workspaceId, {
    ...refs, title: "bad", summary: "bad", priority: "medium"
  }), error);
  assert.equal(store.listIssues(workspaceId).length, before);
});

test("notification update is recipient scoped", () => {
  const seed = createSeedState();
  const store = createMemoryStore(seed);
  const workspaceId = seed.workspaces[0].id;
  const foreign = seed.notifications.find((item) => item.workspaceId === workspaceId && item.memberId !== store.getCurrentMemberId(workspaceId));
  assert.ok(foreign, "seed must include another recipient");
  assert.throws(() => store.updateNotification(workspaceId, foreign.id, "read"), /not found/);
});

test("presence registry removes only the disconnected socket and reports an empty last state", () => {
  const registry = new PresenceRegistry();
  registry.upsert("socket-a", { workspaceId: "ws", documentId: "doc", memberId: "member-a" });
  registry.upsert("socket-b", { workspaceId: "ws", documentId: "doc", memberId: "member-b" });
  assert.deepEqual(registry.removeSocket("socket-a")[0].entries.map((entry) => entry.memberId), ["member-b"]);
  assert.deepEqual(registry.removeSocket("socket-b")[0].entries, []);
});

test("inbox summary counts are scoped to this workspace, not just this member", () => {
  const seed = createSeedState();
  const workspaceId = seed.workspaces[0].id;
  const store = createMemoryStore(seed);
  const memberId = store.getCurrentMemberId(workspaceId);
  const baseline = store.getWorkspaceBootstrap(workspaceId).inbox.summary.unread;

  // A notification for the same member in a DIFFERENT workspace must not be
  // counted here. The list is workspace-scoped; the summary has to match it,
  // or the sidebar badge disagrees with the page it links to.
  const template = seed.notifications.find((item) => item.memberId === memberId);
  assert.ok(template, "seed must include a notification for the current member");
  seed.notifications.push({
    ...template,
    id: "notification_other_workspace",
    workspaceId: "workspace_other",
    state: "unread"
  });

  const bootstrap = store.getWorkspaceBootstrap(workspaceId);
  assert.equal(bootstrap.inbox.summary.unread, baseline);
  assert.equal(
    bootstrap.inbox.notifications.some((item) => item.id === "notification_other_workspace"),
    false
  );
  assert.equal(
    bootstrap.inbox.notifications.filter((item) => item.state === "unread").length,
    bootstrap.inbox.summary.unread,
    "summary and list must agree"
  );
});
