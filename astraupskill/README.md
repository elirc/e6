# e6 workspace authorization and safe mutations

This course follows the e6 Fastify API and Next web shell. It repairs workspace membership boundaries in the in-memory store, validates tracker relations before writes, scopes the inbox projection to the current member, and removes socket document presence owned by a disconnected socket. Preserving omitted PATCH fields is **retained** behavior, not a repair: `Object.assign(issue, input, {updatedAt})` already ignored omitted keys before this change (`snapshots/apps__api__src__data__store.ts.txt`). It is now covered by a test, which is a different and weaker claim than having been fixed. Read [01](01-CODEBASE-MAP.md), [02](02-CONCEPTS.md), [03](03-WORKED-CHANGE.md), [04](04-TESTING-AND-DEBUGGING.md), [05](05-PRACTICE.md), [06](06-SOLUTIONS-AND-REVIEW.md), [07](07-TRACE-LAB.md), and [VERIFICATION](VERIFICATION.md). Tests use a factory-created seed state and registered handlers with a fake socket transport. A further test injects three requests into the real Fastify app and closes it afterward, without opening a listener. The demo current user and in-memory restart loss remain explicit limits.

## Start with one observable behavior

Begin with an authorized title edit. Find the seeded workspace, an issue in that workspace, and its current status. Call `updateIssue` with only a title. The title changes, while omitted status and assignee fields retain their values. Next, try the same edit with a status from another issue type. The entire edit is rejected before the title or planner state changes. This pair teaches a useful review habit: state what should happen on success, then state what must remain unchanged on rejection.

Run the command in the verification chapter before attempting the exercises. Open [the store](../apps/api/src/data/store.ts), [the registered socket handlers](../apps/api/src/realtime/socket-server.ts), and [the boundary tests](../apps/api/tests/boundaries.test.ts) together. Chapter 03 contains a complete executed test; chapter 06 contains the full socket fixture and its assertions. The original store snapshot in `snapshots` lets you compare the missing guard with the repaired implementation.

Work through the course in three sessions: first membership and relations, then projections and mutation ordering, then asynchronous socket cleanup. Explain the reason for every guard before copying it into another project. A project ID, member ID, status ID, and socket ID all look like strings, but they establish different relationships. Treating them as interchangeable is the source of the defects this course repairs.

## Before you start

**Prerequisites.** TypeScript, `async`/`await`, and the idea of an HTTP status
code. You do *not* need prior Fastify, Socket.IO or npm-workspaces experience -
each is introduced in the glossary below and used in small pieces.

**Toolchain.** Node >= 22 (`engines` in `package.json`), npm 10.x. No database,
no Redis, no ports opened: the store is in memory and the Fastify tests use
`app.inject`.

**Running the tests.** There is now a root script:

```bash
npm test
```

`pretest` builds `@workspace/domain` first, because the API imports it by
package name and the build is what makes it resolvable. The whole cycle takes
about **three minutes** on a cold build - it is not stuck. On Windows the same
command works in PowerShell; nothing here is shell-specific.

**Time estimate (about a day, in the three sessions the chapters assume).**

| Session | Chapters | Budget |
|---|---|---|
| 1. Membership and relations | 01, 02, 03 | 2.5 h |
| 2. Projections and mutation ordering | 04, 05 (ex. 1-5) | 3 h |
| 3. Sockets and presence | 05 (ex. 6-9), 06, 07 | 2.5 h |

## Glossary

| Term | What it means here |
|---|---|
| **Workspace** | The tenant boundary. Every read and write in this store must be scoped to one. |
| **User vs member** | A `User` is a person (`user_maya`). A `Member` is that person *inside one workspace* (`member_maya`), carrying the role. Authorization uses the member, never the user. |
| **memberId vs socket.id** | `memberId` is who you are; `socket.id` is one browser tab's connection. One member can hold several sockets, which is exactly why presence must be cleaned up per socket. |
| **Projection** | The object a request returns, assembled from the store. `getWorkspaceBootstrap` is one big projection. |
| **Seed state** | The starting data, built by `createSeedState()`. `createMemoryStore(seed)` takes it as an argument, so each test gets its own copy. |
| **`app.inject`** | Fastify's way of running a real request through the real app without binding a TCP port. The handler, hooks and error mapping all run. |
| **Acknowledgment callback** | The last argument of a Socket.IO event handler: the server calls it to answer that one emit, like a return value over the wire. |
| **`StoreError`** | A domain error carrying a `statusCode`. Fastify honors that field, so a store-level 403/404 becomes an HTTP 403/404 without a translation layer. |
| **Guard** | A check that runs *before* a mutation and throws. `requireMember(workspaceId, roles?)` is the guard this course adds everywhere. |
| **Cursor** | An opaque position marker for pagination. Validated here so a client cannot send something that changes the query's meaning. |
| **npm workspace** | One repository holding several packages (`apps/api`, `apps/web`, `packages/domain`). They import each other by package name, which is why a build step precedes the tests. |
| **Presence registry** | The in-memory map of who is viewing which document, keyed by socket, with a broadcast on every change - including the change that empties it. |
