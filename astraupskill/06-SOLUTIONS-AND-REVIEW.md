# 06 — matched solutions and review

Part one gives reference solutions for [05-PRACTICE](05-PRACTICE.md). Exercises 1-7 were run exactly as printed, from a copy of `apps/api/tests/` with the no-install command, on Node 22.16: 7 of 7 passed. The exercise 7 fix was also applied to a copy of `store.ts`, and the five `security.test.ts` tests still passed alongside it. Part two is a senior-reviewer pass over what the fix pass left behind.

All solutions assume the fixture from the top of 05. The complete existing suite is in `apps/api/tests/boundaries.test.ts` and `apps/api/tests/security.test.ts`; read it there rather than in a copy.

## Part one: solutions

### Exercise 1

```ts
test("ex1: two stores built from two seeds share nothing", () => {
  const first = createMemoryStore(createSeedState());
  const second = createMemoryStore(createSeedState());
  const before = structuredClone(second.listWorkspaces());
  first.createWorkspace({ name: "Local", slug: "local" });
  assert.equal(first.listWorkspaces().workspaces.length, before.workspaces.length + 1);
  assert.deepEqual(second.listWorkspaces(), before);
});
```

`createSeedState()` builds new arrays on every call, so two stores never alias. Calling `createMemoryStore()` with no argument also works (`store.ts:50`), but passing the seed explicitly is what lets a test reach in and change `currentUserId`.

### Exercise 2

```ts
test("ex2: settings policy by role", () => {
  for (const [userId, allowed] of [["user_maya", true], ["user_jordan", true], ["user_arun", false], ["user_zoe", false]] as const) {
    const { seed, store, workspaceId } = fixture();
    seed.currentUserId = userId;
    if (allowed) assert.equal(store.updateWorkspaceSettings(workspaceId, { name: "Renamed" }).name, "Renamed");
    else assert.throws(() => store.updateWorkspaceSettings(workspaceId, { name: "Renamed" }), (e: any) => e.statusCode === 403);
  }
});
```

A fresh fixture per user matters: a successful rename by the owner would otherwise leak into the guest's case.

### Exercise 3

```ts
test("ex3: inbox projection and summary agree", () => {
  const { store, workspaceId } = fixture();
  const me = store.getCurrentMemberId(workspaceId);
  const { inbox } = store.getWorkspaceBootstrap(workspaceId);
  assert.ok(inbox.notifications.length > 0);
  assert.ok(inbox.notifications.every((n) => n.memberId === me));
  assert.equal(inbox.summary.unread, inbox.notifications.filter((n) => n.state === "unread").length);
});
```

The `length > 0` assertion guards against a vacuous pass: `[].every(...)` is `true`.

### Exercise 4

```ts
test("ex4: every rejected create leaves issues and planner untouched", () => {
  const { seed, store, workspaceId } = fixture();
  const good = { projectId: "project_launchpad", issueTypeId: "issue_type_feature", statusId: "status_todo", title: "t", summary: "s", priority: "medium" as const, labelIds: [] as string[] };
  for (const bad of [{ projectId: "project_missing" }, { statusId: "status_missing" }, { assigneeMemberId: "member_foreign" }, { labelIds: ["label_foreign"] }]) {
    const before = structuredClone({ issues: seed.issues, actionItems: seed.actionItems });
    assert.throws(() => store.createIssue(workspaceId, { ...good, ...bad }), (e: any) => e.statusCode === 404);
    assert.deepEqual({ issues: seed.issues, actionItems: seed.actionItems }, before);
  }
});
```

### Exercise 5

```ts
test("ex5: title-only update keeps other fields; foreign assignee changes nothing", () => {
  const { seed, store, workspaceId } = fixture();
  const original = structuredClone(seed.issues.find((i) => i.id === "issue_doc_presence")!);
  const updated = store.updateIssue(workspaceId, original.id, { title: "Renamed" });
  assert.equal(updated.statusId, original.statusId);
  assert.equal(updated.assigneeMemberId, original.assigneeMemberId);
  assert.equal(updated.dueDate, original.dueDate);
  const snapshot = structuredClone(updated);
  assert.throws(() => store.updateIssue(workspaceId, original.id, { title: "Again", assigneeMemberId: "member_foreign" }), /Assignee not found/);
  assert.deepEqual(seed.issues.find((i) => i.id === original.id), snapshot);
});
```

`updated` is the live object in `seed.issues`, which is why the snapshot must be a clone. If you add explicit null clearing later, add a schema test and a store test together; do not silently treat null as omission.

### Exercise 6

```ts
test("ex6: a socket that moves to a second document stays listed on the first", () => {
  const registry = new PresenceRegistry();
  registry.upsert("tab-1", { workspaceId: "ws", documentId: "doc-a", memberId: "m" });
  const onB = registry.upsert("tab-1", { workspaceId: "ws", documentId: "doc-b", memberId: "m" });
  assert.equal(onB.length, 1);
  const changes = registry.removeSocket("tab-1");
  assert.deepEqual(changes.map((c) => c.key).sort(), ["ws:doc-a", "ws:doc-b"]);
});
```

`upsert` (`presence-registry.ts:7-16`) only ever *adds* keys to `keysBySocket`. Until the socket disconnects, everyone watching document A keeps seeing this tab there. One fix: have `doc:presence` carry an explicit "left" event, or make `upsert` remove the socket from its previous key in the same workspace before adding the new one and return both changed lists so the handler can broadcast both.

### Exercise 7

```ts
test("ex7: which store reads check membership", () => {
  const { seed, store, workspaceId } = fixture();
  seed.currentUserId = "user_outsider";
  for (const read of [() => store.listProjects(workspaceId), () => store.listChannels(workspaceId), () => store.listIssues(workspaceId)])
    assert.throws(read, (e: any) => e.statusCode === 403);
  assert.ok(store.listDocuments(workspaceId).length > 0);
  assert.ok(store.listActionItems(workspaceId).actionItems.length > 0);
  assert.ok(store.listContacts(workspaceId).companies.length > 0);
  assert.ok(store.listActivities(workspaceId).length > 0);
  assert.equal(store.updateActionItem(workspaceId, "action_item_rollout", { status: "done" }).status, "done");
});
```

After adding `this.requireMember(workspaceId);` as the first line of `listDocuments`, replace its assertion with `assert.throws(() => store.listDocuments(workspaceId), (e: any) => e.statusCode === 403)`. Nothing else in `security.test.ts` depends on the unguarded behavior. The socket `doc:presence` handler calls `listDocuments` only after `getCurrentMemberId` (`socket-server.ts:53-54`), so it is unaffected too.

### Exercises 8 and 9

Model them on `boundaries.test.ts:66-94`. For a denied join, pass `(value) => acks.push(value)` as the acknowledgment and assert `acks.at(-1).ok === false` and `socket.joined` is unchanged. For the duplicate `clientMessageId`, note what you are proving: `createMessage` returns the earlier message object (`store.ts:225-227`), so the second acknowledgment carries the same `id`. The handler still *broadcasts* it a second time (`socket-server.ts:42`), which a client must tolerate.

## Part two: senior review

Each finding below was checked by reading the cited lines. Findings 1, 2, 3, 5 and 6 were also confirmed with characterization tests (exercises 6 and 7, plus a throwaway test run the same way).

### 1. Six reads and one update skip the membership guard (high)

`listDocuments` (`store.ts:425`), `listDocumentRevisions` (`:455`), `listActionItems` (`:459`), `listContacts` (`:500`), `listActivities` (`:540`) and `listRelations` (`:544`) filter by `workspaceId` but never call `requireMember`. Their routes (`routes/docs.ts:6-9`, `:21-24`; `routes/planner.ts:6-9`; `routes/contacts.ts:6-9`; `routes/platform.ts:11-19`) add no check either. `updateActionItem` (`:485-498`) mutates any action item in the named workspace without a membership or owner check. The fix pass's guard work covered the tracker, inbox, chat and settings paths and stopped there; `security.test.ts` has no test for any of these methods, so nothing flags the gap. **Fix:** `requireMember` as the first line of each, plus a member-owns-item check in `updateActionItem`, and one parameterized test over all store reads with a non-member.

### 2. Idempotency lookup runs before authorization (medium)

`createMessage` returns an existing message for a matching `clientMessageId` (`store.ts:216-227`) *before* calling `getCurrentMemberId` (`:229`). A throwaway test switched `currentUserId` to a non-member and got the earlier message back instead of a 403. Any "return the cached result" shortcut must sit behind the same guard as the real work. **Fix:** move `getCurrentMemberId` and the channel lookup above the dedupe block.

### 3. Validation errors and some lookups become 500 (medium)

Fastify maps an error to its `statusCode` and otherwise to 500. Two classes of error have none:

- Every route calls `schema.parse(request.body)` directly (for example `routes/tracker.ts:18`). A `ZodError` has no `statusCode`, and the app registers no error handler (`app.ts`), so a malformed body is reported as a server error rather than 400.
- `addReaction` (`store.ts:262`), `updateActionItem` (`:494`) and `getWorkspace` (`:83`) throw plain `Error` for a missing record. A throwaway test confirmed the thrown errors carry no `statusCode`.

**Fix:** a `setErrorHandler` that maps `ZodError` to 400, and `StoreError(..., 404)` in those three places.

### 4. Roles are checked in two places only (medium)

Only `updateWorkspaceSettings` (`:137`) and `createProject` (`:314`) pass a role list. A `guest` (`member_zoe`) can create channels, post, create and edit issues, create documents and contacts. `domain/src/types.ts:12` declares the role vocabulary and the Prisma schema has a `Permission` model (`packages/db/prisma/schema.prisma:551`), but nothing consults them at runtime.

### 5. Private channels are not private (medium)

`createChannel` sets `memberIds` to every member of the workspace regardless of `kind` (`store.ts:190`), so a `private` or `dm` channel created through the API includes the guest. `listMessages` (`:206-209`) checks workspace membership only, never `channel.memberIds`. A throwaway test confirmed a new `private` channel lists `member_zoe`.

### 6. Unvalidated foreign keys on contacts (low)

`createContact` stores whatever `companyId` it is given (`:507-524`); a throwaway test stored `"company_in_other_workspace"` without error. `createIssue` shows the right pattern for references (`:336-343`).

### 7. Presence and sockets (low-medium)

- A socket that moves between documents stays listed on every document it ever announced until it disconnects (exercise 6).
- `workspace:join` uses a full `getWorkspaceBootstrap` as its membership check (`socket-server.ts:29`), building the entire workspace projection just to discard it. `getCurrentMemberId` is the cheaper, clearer check.
- A member removed from a workspace keeps their joined room; nothing re-checks membership after join.
- Socket.IO is created with `cors: { origin: true }` (`socket-server.ts:12-14`) while HTTP uses `config.origin` (`app.ts:18-21`). The two transports have different origin policies.

### 8. Smaller notes

- Issue numbers are `count + 1` per project (`store.ts:344`); safe only while nothing deletes issues.
- `createWorkspace` does not check slug uniqueness (`:105-131`).
- The planner route accepts `source: z.any()` (`routes/planner.ts:18`) and stores it verbatim as an `ObjectReference`.
- Several endpoints are stubs that return success without changing anything: auth register/login/logout/password-reset (`routes/auth.ts`), invites and invite-accept (`routes/workspaces.ts:35-50`), unsubscribe (`routes/inbox.ts:21-27`).

### Test gaps worth closing

- No test calls any of the unguarded methods in finding 1 as a non-member.
- No test sends a malformed body through `app.inject` (finding 3).
- No test for `clientMessageId` dedupe at all, let alone its ordering (finding 2).
- No test for presence across two documents (finding 7).
- `boundaries.test.ts` cannot run without installing `socket.io` and `fastify`; only the five `security.test.ts` tests run on a bare clone.
