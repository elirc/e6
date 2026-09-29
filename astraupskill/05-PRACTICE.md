# 05 — practice exercises

1. Build two isolated stores from `createSeedState`; mutate one with `createWorkspace` and assert the other does not see it.

2. Change the current user to the seeded ordinary member and assert settings throws permission denied. Change back to the owner and assert a name update succeeds.

3. Call bootstrap and assert every inbox notification and preference has the current member id. Try updating a notification owned by another member and assert not found.

4. Create an issue with a project from another workspace, an issue type from another project, an invalid status, an unknown assignee, and an unknown label. After every throw compare issue and planner snapshots.

5. Update a seeded issue with only title. Assert status, assignee, and due date remain. Then attempt a foreign assignee and assert no fields changed.

6. Use a fake socket to send `workspace:join` with null and an inaccessible workspace. Assert safe callback errors and no join calls.

7. Send chat to a channel in another workspace. Assert callback failure and no message. Send the same clientMessageId twice and assert one message.

8. Send document presence with a forged memberId, then disconnect. Assert derived identity and removal by socket ownership.

9. Design a Fastify integration test that injects a real request and closes the app. Mark database persistence and multi-process presence as proposed limits.

## Acceptance criteria before implementation

For exercises 1-5, capture independent snapshots with `structuredClone`. A variable that points to the same issue object is not a before snapshot because `Object.assign` mutates that object. Require at least one notification for another recipient before testing a forbidden update, and at least one current-recipient row before checking the allowed projection. State exactly which arrays should remain unchanged after each rejected operation.

For exercises 6-8, record emitted events and room names. A successful join should name `workspace:<workspaceId>`. A denied join must not add a room, even when the supplied acknowledgment is not a function. A presence event for a valid document should contain the store-derived member identity. A malformed cursor or unknown document must not add a broadcast. Keep one other socket active while disconnecting the first; only then disconnect the last and require an empty list.

Exercise 7's duplicate-message behavior is an exploration of the existing implementation, not a newly delivered guarantee. Inspect `createMessage` and define the required scope of a `clientMessageId` before testing it. Should uniqueness apply to a channel, member or entire workspace? Write that contract first. The current repair checks channel ownership but does not introduce durable idempotency or a database unique constraint.

## Exercise 10: the failure lab

Work through the four deliberate breakages in
[04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md). For each one, record
the file and line you changed, the first failing assertion, and - for the case
that fails *nothing* - the test you would have to write. Restore each file from
`snapshots/` before the next case (snapshot files are named after their
path, e.g. `apps__api__src__data__store.ts.txt`).

## Exercise 11: fill in one row of the guard matrix

Pick a blank in the right-hand column of the matrix in
[01-CODEBASE-MAP](01-CODEBASE-MAP.md) - for example "any member may edit any
issue". Write the guard, add a test that a member without the required role is
rejected with 403 **and** that the issue is unchanged afterwards, and then
update the matrix row. This is the ownership/authorization exercise the rest of
the course builds toward: the store now knows *who* you are everywhere, but it
does not yet ask *whether you may* everywhere.
