# 04 — finite boundary tests

Use `createSeedState` and `createMemoryStore(seed)` for each test. Changing `seed.currentUserId` to an ordinary member proves settings denial while leaving the global singleton untouched. Create a synthetic second workspace with no member and assert `getWorkspaceBootstrap` throws. For tracker rejection, snapshot `store.listIssues(workspaceId)` before calling createIssue with a missing project, then compare count and records after the throw.

A valid issue fixture should use the seeded project, its feature type, a status from that type, a workspace member assignee, and a workspace label. Assert the issue and planner item are returned. For an invalid status or foreign label, assert no issue count or planner count changes. For updateIssue, pass `{title:'renamed'}` and compare status before and after; pass a foreign assignee and verify the title also remains unchanged because validation runs first.

Fastify route tests should use `app.inject` and close the app in `t.after`. Socket tests should use a fake io/socket with handler maps. Join a valid workspace and then try an unknown workspace; no protected room should be joined. Send null to each handler to prove destructuring occurs inside a try. For presence, submit a forged memberId, assert emitted data contains the derived member, disconnect, and assert only that socket’s entry is removed. These mocks prove branch behavior, not a real network or persistence transaction.

## The command that runs the eight tests

There is no test runner config to find: the root `package.json` names the two files directly, and `pretest` builds the domain package first so the API tests import compiled types rather than source.

```json
  "scripts": {
    "test": "tsx --test apps/api/tests/security.test.ts apps/api/tests/boundaries.test.ts",
    "pretest": "npm run build --workspace @workspace/domain"
  }
```

## What actually ran

The delivered suite contains eight Node tests across `security.test.ts` and `boundaries.test.ts`. Four cover settings denial, invalid create relations, recipient-scoped updates, and registry cleanup. Three further tests execute isolated-store positive CRUD and inbox filtering, rejected updates with unchanged records, and the real registered socket handlers with a fake transport. The eighth test uses real Fastify `app.inject` calls to verify a valid bootstrap (200), denied workspace (403), and missing issue (404). Repeated client message IDs and additional planner assertions remain extension exercises unless present in those files.

The fake transport implements only `on`, `join`, `emit`, a trigger helper, and a room emitter. A trigger awaits the registered callback, which matters after `workspace:join` was changed to await its room join. Sending null with a nonfunction acknowledgment argument must finish without a second exception in the catch branch. Sending malformed cursor coordinates must emit `doc:error` and leave the broadcast count unchanged.

When a negative assertion passes, inspect the positive fixture. The socket test first creates valid presence and asserts the actual derived member ID. It then sends invalid input and checks that no new broadcast appears. Finally it adds a second socket, removes the first, and verifies one entry remains before removing the second and expecting an empty list. These intermediate observations prevent a broken handler that never registers presence from passing a cleanup test.

## What a real boundary test looks like

The fourth test is worth copying as a pattern. It runs three requests through
the *actual* Fastify app - routes, hooks and error mapping included - without
binding a port, and closes the app in a `finally`:

~~~ts
const app = await buildApp();
try {
  const workspaceId = createSeedState().workspaces[0].id;
  const allowed = await app.inject({ method: "GET", url: `/api/workspaces/${workspaceId}/bootstrap` });
  assert.equal(allowed.statusCode, 200);
  assert.ok(allowed.json().workspace.id);

  const denied = await app.inject({ method: "GET", url: "/api/workspaces/unknown-workspace/bootstrap" });
  assert.equal(denied.statusCode, 403);

  const missing = await app.inject({
    method: "PATCH",
    url: `/api/workspaces/${workspaceId}/tracker/issues/unknown-issue`,
    payload: { title: "No mutation" }
  });
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.json().message, "Issue not found");
} finally {
  await app.close();
}
~~~

The 403 and 404 are not asserted because someone wrote them in the route. They
come from `StoreError`:

~~~ts
export class StoreError extends Error {
  constructor(message: string, readonly statusCode: 400 | 403 | 404) {
    super(message);
    this.name = "StoreError";
  }
}
~~~

Fastify reads `error.statusCode` off a thrown error, so a domain rule -
"you are not a member of this workspace" - becomes an HTTP status with no
mapping table in between. That is why a store-level test and an HTTP-level test
agree here.

## Failure lab: make it red on purpose

Break one thing, run `npm test`, write down the first failing assertion, then
restore it from `snapshots/` (snapshot files are named after their path,
e.g. `apps__api__src__data__store.ts.txt`).

1. **Remove a membership guard.** Delete `this.requireMember(workspaceId)` from
   `getWorkspace`. Expect the owner/maintainer settings test to keep passing and
   the *bootstrap* path to change behavior. Note carefully which test catches it
   and which does not - that gap is why a guard matrix (chapter 01) is worth
   keeping.
2. **Loosen the status check.** In `updateIssue`, drop the
   `issueTypeId` comparison so any status in the workspace is accepted. Expect
   `"tracker creation rejects every invalid relation before mutation"`'s sibling
   assertion `/Status not found/` to fail - and note that the `assert.deepEqual`
   on `seed.actionItems` is what proves nothing was mutated before the throw.
3. **Re-break the inbox summary.** Restore the member-only
   `deriveInboxSummary`. Expect
   `"inbox summary counts are scoped to this workspace, not just this member"`
   to fail on `summary.unread`, one higher than the baseline.
4. **Keep the presence entry.** In the `disconnect` handler, remove the
   per-socket removal. Expect the presence test to fail on the *last*
   broadcast: the final state should be an empty list, and instead it still
   holds the departed socket.

Case 1 is the valuable one. A breakage that no test catches tells you more
about your suite than three that do.
