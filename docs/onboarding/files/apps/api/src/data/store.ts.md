# `apps/api/src/data/store.ts`

## What This File Is For

The in-memory domain store. Every HTTP route and socket handler in `apps/api` calls a method on it, and it is where authorization, reference validation, derived writes and read projections all live.

## Key Exports / Main Units

- `MemoryStore` (line 47) — class holding a mutable `SeedState` passed to its constructor (`:50-52`), defaulting to a fresh `createSeedState()`.
- `store` (`:549`) — the singleton used by routes and `attachSocketServer`.
- `createMemoryStore(seed?)` (`:551`) — factory used by tests to get an isolated store whose seed they can still reach and mutate.
- Module-private helpers: `deriveInboxSummary` (`:26-39`) computes unread / archived / direct-message counts for **one member in one workspace**, using the same filter as the inbox list; `stamp` (`:41-45`) fills `createdAt`/`updatedAt`/`createdBy`.

## How It Works

**Identity.** There is no session. `state.currentUserId` (seeded as `user_maya`) is "the caller". Two private checks turn it into a workspace member:

- `requireMember(workspaceId, roles?)` (`:54-61`) throws `StoreError("Workspace access denied", 403)` for a non-member and `StoreError("Workspace permission denied", 403)` if a role list is given and the member's role is not in it.
- `getCurrentMemberId(workspaceId)` (`:88-96`) does the same lookup and returns the member ID, throwing `StoreError(..., 403)` for a non-member.

`StoreError` (`store-error.ts`) carries `statusCode`, which Fastify uses as the HTTP status. A plain `Error` becomes a 500.

**Reads.** `getWorkspaceBootstrap` (`:143-178`) checks membership, then assembles every module's data for the workspace into one projection; inbox notifications and preferences are additionally filtered to the current member. `getTrackerSnapshot` (`:414-423`) composes `listProjects` and `listIssues`. `listNotifications` (`:279-293`) filters by member plus optional state/category.

**Writes.**

- `createWorkspace` (`:105-131`) creates the workspace and an owner membership for the current user.
- `createMessage` (`:211-257`) returns an existing message if `clientMessageId` matches in the same channel; otherwise checks membership and that the channel is in the workspace, appends the message, increments the channel's `unreadCount`, and prepends an `Activity`.
- `createIssue` (`:330-366`) validates project, issue type (in project), status (of type), assignee and labels **before** any write, then numbers the issue per project, prepends it, and calls `ensureActionItemForIssue`.
- `updateIssue` (`:368-383`) checks membership, the issue, assignee and status-of-this-issue's-type, then `Object.assign`s only supplied fields.
- `ensureActionItemForIssue` (`:385-412`) creates a planner item for the assignee when the issue's status category is `todo`, or touches `updatedAt` on the existing one (matched by owner + source issue), so repeated updates do not duplicate it.

## Things A Junior Dev Should Notice

- Guards are per method, not per store. `listDocuments`, `listDocumentRevisions`, `listActionItems`, `listContacts`, `listActivities`, `listRelations` and `updateActionItem` have **no** membership check (`:425`, `:455`, `:459`, `:500`, `:540`, `:544`, `:485`). When adding a method, copy the guard from a guarded neighbour.
- In `createMessage` the `clientMessageId` lookup (`:216-227`) runs before the membership check (`:229`).
- Only `updateWorkspaceSettings` (`:137`) and `createProject` (`:314`) check roles.
- Methods return live objects from the state arrays. A caller that mutates a returned issue mutates the store.
- `addReaction`, `updateActionItem` and `getWorkspace` throw plain `Error` for missing records (`:262`, `:494`, `:83`), which surfaces as 500 instead of 404.

## Review Notes

- Every new tenant-scoped method: guard first, validate every referenced ID against the same `workspaceId`, mutate last.
- Every new "return cached result" shortcut must sit behind the same guard as the real work.
- Tests: `apps/api/tests/security.test.ts` and `boundaries.test.ts`; the five in `security.test.ts` run with no install (see `astraupskill/README.md`).

## Exercise

As a non-member (`seed.currentUserId = "user_outsider"`), call every public `list*` method and sort them into "throws 403" and "returns data". Compare your list with the guard matrix in `astraupskill/01-CODEBASE-MAP.md`.
