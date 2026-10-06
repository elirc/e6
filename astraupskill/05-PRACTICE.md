# 05 — practice exercises

Exercises 1-7 run with **no `npm install`**. Put them in one file, `apps/api/tests/practice.test.ts`, and run it from the repo root with the command from the [README](README.md#before-you-start):

```bash
node --experimental-transform-types --import 'data:text/javascript,import{register}from"node:module";register("data:text/javascript,export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith(\".\"))return n(s+\".ts\",c);throw e}}")' --test apps/api/tests/practice.test.ts
```

Start the file with the same fixture `boundaries.test.ts` uses:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { createSeedState } from "../src/data/seed";
import { createMemoryStore } from "../src/data/store";
import { PresenceRegistry } from "../src/realtime/presence-registry";

function fixture() {
  const seed = createSeedState();
  const store = createMemoryStore(seed);
  const workspaceId = seed.workspaces[0].id;
  return { seed, store, workspaceId };
}
```

Two habits apply to every exercise. Take "before" snapshots with `structuredClone`: a variable pointing at the same issue object is not a snapshot, because `Object.assign` mutates that object. And assert the *kind* of failure (`(e) => e.statusCode === 403`, or a message regex), not just that something threw.

Exercises 8-9 need the installed suite (`npm test`) because they touch the Socket.IO handlers. Exercises 10-11 are review exercises.

---

## Exercise 1 — Isolated stores (easy)

**Goal.** Prove two stores built from two `createSeedState()` calls share no state.

**Hints.** `createWorkspace` pushes into `state.workspaces` (`store.ts:121`). Snapshot `second.listWorkspaces()` before mutating `first`.

**Check.** `first.listWorkspaces().workspaces.length` grows by one and `second.listWorkspaces()` deep-equals its snapshot.

## Exercise 2 — The settings role policy (easy)

**Goal.** Show which of the four seeded users may rename the workspace.

**Hints.** Set `seed.currentUserId` to `user_maya`, `user_jordan`, `user_arun`, `user_zoe` in turn, with a fresh fixture each time. Their roles are in `seed.ts` around lines 191-218.

**Check.** Owner and maintainer get back a workspace whose `name` is the new value; member and guest throw an error with `statusCode === 403`.

## Exercise 3 — Projection and summary agree (easy-medium)

**Goal.** Prove the bootstrap inbox only contains the current member's rows and that the unread badge matches the list.

**Hints.** `getWorkspaceBootstrap(ws).inbox` has `notifications` and `summary`. Compare `summary.unread` with the number of `"unread"` items in the list, as `security.test.ts:71-78` does.

**Check.** At least one notification exists; every one has `memberId === store.getCurrentMemberId(ws)`; the unread counts are equal.

## Exercise 4 — Every rejected create changes nothing (medium)

**Goal.** For four bad inputs to `createIssue` — missing project, missing status, foreign assignee, foreign label — prove each throws 404 and leaves both `seed.issues` and `seed.actionItems` unchanged.

**Hints.** A valid base input is `{ projectId: "project_launchpad", issueTypeId: "issue_type_feature", statusId: "status_todo", title, summary, priority: "medium", labelIds: [] }`. Spread each bad field over it. Snapshot both arrays *inside* the loop. `security.test.ts:15-31` checks only the issue count; you are checking more.

**Check.** Four `assert.throws(..., (e) => e.statusCode === 404)` pass and the two arrays deep-equal their snapshots after each.

## Exercise 5 — Omission versus rejection (medium)

**Goal.** Update `issue_doc_presence` with only a new title, then try another update that also names a foreign assignee.

**Hints.** Record status, assignee and due date first. After the rejected call, compare the whole issue with a `structuredClone` taken after the first update.

**Check.** The first update keeps `statusId`, `assigneeMemberId` and `dueDate`; the second throws `/Assignee not found/` and the issue deep-equals its snapshot (the title did *not* change to the second value).

## Exercise 6 — A tab that changes documents (medium-hard)

**Goal.** One browser tab (one socket) views document A, then document B. Characterize what the presence registry reports.

**Hints.** Call `registry.upsert("tab-1", ...)` twice with the same workspace and member but different `documentId`. Read `upsert` (`presence-registry.ts:7-16`): does it ever remove the socket from a key it held before? Then call `removeSocket("tab-1")` and look at which keys it reports.

**Check.** A characterization test passes asserting that `removeSocket` returns changes for **both** `ws:doc-a` and `ws:doc-b` — meaning the tab was still listed on A while it was looking at B. Write one sentence on what the fix should be; [06](06-SOLUTIONS-AND-REVIEW.md#exercise-6) has one.

## Exercise 7 — Which reads check membership? (hard)

**Goal.** Set `seed.currentUserId` to a user with no membership (`"user_outsider"`) and classify every `list*` method on the store as guarded or unguarded. Then fix one.

**Hints.** Guarded methods call `requireMember` or `getCurrentMemberId` first. Read `listProjects` (`store.ts:308`) and `listDocuments` (`:425`) side by side. Also try `updateActionItem(ws, "action_item_rollout", { status: "done" })`.

**Check.** A characterization test passes in which `listProjects`, `listChannels` and `listIssues` throw `statusCode === 403` while `listDocuments`, `listActionItems`, `listContacts` and `listActivities` return non-empty results and `updateActionItem` succeeds. Then add `this.requireMember(workspaceId);` to `listDocuments`, flip its assertion to `throws`, and confirm the five tests in `security.test.ts` still pass with the same command. Revert the source change with `git checkout -- apps/api/src/data/store.ts` when you are done.

## Exercise 8 — Socket join and chat (needs `npm install`)

**Goal.** Extend the fake-transport test in `boundaries.test.ts:66-94`: send `workspace:join` with `null` and with an unknown workspace; send `chat:send` to a channel from another workspace; send the same `clientMessageId` twice.

**Hints.** Reuse `FakeSocket` (`boundaries.test.ts:56-64`). Pass a real function as the acknowledgment so you can record `{ ok }`. For the cross-workspace channel, push a synthetic channel with another `workspaceId` into `seed.channels`. Decide first what scope `clientMessageId` should have — channel, member or workspace — by reading `store.ts:216-227`.

**Check.** `npm test` reports 10 tests, all passing: denied joins add no room and acknowledge `ok: false`; the foreign channel acknowledges `ok: false` and adds no message; the duplicate returns the same message `id`.

## Exercise 9 — Presence identity (needs `npm install`)

**Goal.** Prove a forged `memberId` in a `doc:presence` payload is ignored and that disconnect removes only that socket's entry.

**Hints.** The existing socket test already does most of this (`boundaries.test.ts:80-93`). Add a second document so exercise 6's behavior shows up through the real handler.

**Check.** `npm test` passes, and your new assertion shows the broadcast after the second document still lists the socket on the first.

## Exercise 10 — The failure lab

Work through the four deliberate breakages in [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md#failure-lab-make-it-red-on-purpose). For each one, record the file and line you changed, the first failing assertion, and — for the case that fails *nothing* — the test you would have to write. Restore each file with `git checkout -- <path>`, not from `snapshots/`.

## Exercise 11 — Fill in one row of the guard matrix

Pick a row with a gap in the matrix in [01-CODEBASE-MAP](01-CODEBASE-MAP.md#per-endpoint-guard-matrix) — for example "any member, including a guest, may edit any issue". Write the guard, add a test that a member without the required role is rejected with 403 **and** that the issue is unchanged afterwards, and update the matrix row. The store now knows *who* you are on most paths, but it does not yet ask *whether you may*.
