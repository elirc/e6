# 03 — worked change: validate then mutate

A valid issue creation begins with `store.createIssue(workspaceId, input)` (`apps/api/src/data/store.ts:330-366`). The store resolves the current member, then project, issue type, status, assignee, and every label. Only after all lookups pass does it allocate the project-local number, push the issue, and call `ensureActionItemForIssue`. A foreign project fails before either array changes. An unknown label fails before a planner item can appear.

Two details are easy to miss. The project-local number is `count of issues in the project + 1` (`:344`), which is only safe because nothing ever deletes an issue; the Prisma schema's `(workspaceId, identifier)` uniqueness would catch a collision later, the memory store would not. And `project?.key ?? "ISS"` (`:351`) has a dead fallback, since `project` was already proven to exist at `:337`.

An update (`:368-383`) follows the same pattern. The existing issue is first scoped by workspace and id. The caller must be a workspace member. Candidate `statusId` must belong to the existing issue type and workspace; `assigneeMemberId` must belong to the workspace. `Object.assign` then applies only supplied properties and `ensureActionItemForIssue` runs on the resulting issue. The implementation deliberately supports omission; callers can update a title without clearing an existing status. If a future API adds explicit null clearing, its schema must distinguish absent from null and the store contract must document which fields allow null.

For presence (`apps/api/src/realtime/socket-server.ts:49-60`), the handler accepts workspaceId, documentId, and cursor but ignores a submitted memberId. It calls `getCurrentMemberId`, verifies the document with `listDocuments`, and stores the entry under `socket.id`. Disconnect iterates keys owned by that socket, deletes only those entries, and broadcasts the remaining list. An invalid payload emits `doc:error` and never mutates the map.

## Complete executed update regression

This case is `apps/api/tests/boundaries.test.ts:41-53`. Keep that file's imports for `node:test` and `node:assert/strict`, plus its `fixture()` helper, which returns a fresh seed, store and workspace ID. The case is already included in the delivered suite; modify it in place rather than pasting a duplicate. Notice that it asserts both the issue and planner state. A guard that rejects only after changing the title will fail this test even when the number of issues remains unchanged.

```ts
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

```
