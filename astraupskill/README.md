# e6 workspace authorization and safe mutations

This course follows the e6 Fastify API and Next web shell. The fix pass it documents repaired workspace membership boundaries in the in-memory store, validated tracker relations before writes, scoped the inbox projection to the current member, and removed socket document presence owned by a disconnected socket. Preserving omitted PATCH fields is **retained** behavior, not a repair: `Object.assign(issue, input, {updatedAt})` already ignored omitted keys before this change (`snapshots/apps__api__src__data__store.ts.txt`). It is now covered by a test, which is a weaker claim than having been fixed.

The repair was not applied to every store method. Six read methods and one update still skip the membership check; chapter [01](01-CODEBASE-MAP.md#per-endpoint-guard-matrix) lists them and [06](06-SOLUTIONS-AND-REVIEW.md) reviews them. The demo's single hard-coded current user (`currentUserId: "user_maya"`, `apps/api/src/data/seed.ts:745`) and in-memory restart loss remain explicit limits.

## Start with one observable behavior

Begin with an authorized title edit. Find the seeded workspace, an issue in that workspace, and its current status. Call `updateIssue` with only a title. The title changes, while omitted status and assignee fields retain their values. Next, try the same edit with a status from another issue type. The entire edit is rejected before the title or planner state changes. This pair teaches a useful review habit: state what should happen on success, then state what must remain unchanged on rejection.

Open [the store](../apps/api/src/data/store.ts), [the registered socket handlers](../apps/api/src/realtime/socket-server.ts), and [the boundary tests](../apps/api/tests/boundaries.test.ts) together. The original store snapshot in `snapshots/` lets you compare the missing guard with the repaired implementation:

```bash
git diff --no-index astraupskill/snapshots/apps__api__src__data__store.ts.txt apps/api/src/data/store.ts
```

A project ID, member ID, status ID, and socket ID all look like strings, but they establish different relationships. Treating them as interchangeable is the source of the defects this course repairs.

## Before you start

**Prerequisites.** TypeScript, `async`/`await`, and the idea of an HTTP status code. You do *not* need prior Fastify, Socket.IO or npm-workspaces experience.

**Toolchain.** Node >= 22 (`engines` in `package.json`), npm 10.x. No database, no Redis, no ports opened: the store is in memory and the Fastify test uses `app.inject`.

**Running the full suite** (needs `npm install`):

```bash
npm test
```

`pretest` builds `@workspace/domain` first. The recorded run took about three minutes; it is not stuck. The suite is 9 tests: 5 in `apps/api/tests/security.test.ts` and 4 in `apps/api/tests/boundaries.test.ts`.

**Running without installing anything.** `security.test.ts` imports only `seed.ts`, `store.ts` and `presence-registry.ts`, which use nothing outside Node. Two things stop plain Node from loading them: the relative imports have no `.ts` extension, and `StoreError` uses a TypeScript parameter property (`readonly statusCode` in the constructor), which needs type *transformation*, not just stripping. This command handles both with an inline resolve hook:

```bash
node --experimental-transform-types --import 'data:text/javascript,import{register}from"node:module";register("data:text/javascript,export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith(\".\"))return n(s+\".ts\",c);throw e}}")' --test apps/api/tests/security.test.ts
```

On Node 22.16 it reports `# pass 5`. `boundaries.test.ts` cannot run this way because it imports `socket.io` and `fastify`. The practice checks in [05](05-PRACTICE.md) use the same command. (Run it from Git Bash, macOS or Linux; PowerShell needs different quoting.)

**Time estimate (about a day).**

| Session | Chapters | Budget |
|---|---|---|
| 1. Membership and relations | 01, 02, 03 | 2.5 h |
| 2. Projections and mutation ordering | 04, 05 (ex. 1-5) | 3 h |
| 3. Sockets, presence and review | 05 (ex. 6-10), 06, 07 | 2.5 h |

## Glossary

| Term | What it means here |
|---|---|
| **Workspace** | The tenant boundary. Every read and write in this store should be scoped to one. |
| **User vs member** | A `User` is a person (`user_maya`). A `Member` is that person *inside one workspace* (`member_maya`), carrying the role. Authorization uses the member, never the user. |
| **memberId vs socket.id** | `memberId` is who you are; `socket.id` is one browser tab's connection. One member can hold several sockets, which is exactly why presence must be cleaned up per socket. |
| **Projection** | The object a request returns, assembled from the store. `getWorkspaceBootstrap` is one big projection. |
| **Seed state** | The starting data, built by `createSeedState()`. `createMemoryStore(seed)` takes it as an argument, so each test gets its own copy. |
| **`app.inject`** | Fastify's way of running a real request through the real app without binding a TCP port. |
| **Acknowledgment callback** | The last argument of a Socket.IO event handler: the server calls it to answer that one emit, like a return value over the wire. |
| **`StoreError`** | A domain error carrying a `statusCode` (`apps/api/src/data/store-error.ts`). Fastify honors that field, so a store-level 403/404 becomes an HTTP 403/404. A plain `Error` has no `statusCode` and becomes a 500. |
| **Guard** | A check that runs *before* a mutation or read and throws. `requireMember(workspaceId, roles?)` (`store.ts:54-61`) and `getCurrentMemberId` (`:88-96`) are the two guards in the store. |
| **Presence cursor** | The `{ x, y }` position a client sends with `doc:presence`. The handler rejects non-finite numbers before broadcasting it. |
| **npm workspace** | One repository holding several packages (`apps/api`, `apps/web`, `apps/worker`, `packages/domain`, `packages/db`). They import each other by package name, which is why a build step precedes `npm test`. |
| **Presence registry** | The in-memory map of who is viewing which document, keyed by socket (`apps/api/src/realtime/presence-registry.ts`), with a broadcast on every change - including the change that empties it. |
