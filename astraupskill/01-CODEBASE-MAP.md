# 01 — map the e6 request

`apps/api/src/app.ts` registers Fastify routes and attaches Socket.IO. Workspace routes call `store.getWorkspaceBootstrap`, settings call `updateWorkspaceSettings`, inbox routes list or update notifications, and tracker routes create or update issues. `packages/domain/src/types.ts` defines workspace roles and relation-shaped records. `apps/api/src/data/seed.ts` creates the fixed demo user and two kinds of member data.

`MemoryStore` owns a `SeedState` and now accepts an optional state in its constructor; `createMemoryStore` makes isolated tests. `requireMember` is the shared authorization seam. It rejects an unknown workspace and, for settings/projects, allows only owner or maintainer. Bootstrap and list methods use the current member. Notification update includes the recipient member in its lookup. Tracker create checks project, issue type, status, assignee, and labels before pushing the new issue or planner item.

The socket server has three relevant events. `workspace:join` authorizes bootstrap before joining. `chat:send` validates its payload and delegates to `createMessage`, which now verifies channel workspace. `doc:presence` derives member identity from the fixed current user, checks document membership, stores the entry under socket id, and removes only that socket on disconnect. The Fastify close hook closes Socket.IO so finite tests terminate.

## Follow the ownership of state

The web workspace calls the API; the API delegates to one module-level `store`. The new test factory creates an independent `MemoryStore` instead of changing that singleton. Supplying an explicit seed gives a test access to synthetic state for before/after assertions. This is dependency injection at a small scale: the production path keeps its existing construction, while tests control their own inputs.

`registerSocketHandlers` is now a callable registration function. The real `attachSocketServer` constructs Socket.IO, creates one `PresenceRegistry` for that server instance, and calls the function on connection. Tests pass a fake socket and fake room emitter to the same registration function. They therefore exercise the actual payload parsing, store lookups, identity derivation and disconnect callback rather than a copied algorithm.

`presence-types.ts` describes one entry. `presence-registry.ts` indexes entries by document and socket, and separately tracks which documents each socket owns. Removing a socket returns the changed document lists, including an empty list for the last departure. The transport broadcasts each returned list. Follow both indexes when debugging a leak: removing a value from the document map while retaining a stale socket key can make later cleanup inconsistent.

## Per-endpoint guard matrix

VERIFICATION names a "complete per-endpoint permission matrix" as follow-up
work. Here is the current state, so you can see both what the change covered
and what it did not. Read it with `apps/api/src/routes/` and
`apps/api/src/data/store.ts` open.

| Area | Store entry point | Guard it has now | Guard it still lacks |
|---|---|---|---|
| Workspace read | `getWorkspace` | `requireMember(workspaceId)` | - |
| Workspace settings | `updateWorkspaceSettings` | `requireMember(workspaceId, ["owner","maintainer"])` | - |
| Bootstrap | `getWorkspaceBootstrap` | `getCurrentMemberId` (throws 403 for a non-member) | - |
| Inbox list | `getWorkspaceBootstrap().inbox` | filtered by `workspaceId` **and** `memberId` | - |
| Inbox update | `updateNotification` | recipient predicate (another member's row is 404) | - |
| Channels / messages | `createMessage` | `getCurrentMemberId` + channel-in-workspace check | per-channel private membership (any member can post to any channel in the workspace) |
| Issue create | `createIssue` | project, issue type, status-belongs-to-type, assignee, labels all resolved and scoped first | field-level write permissions by role |
| Issue update | `updateIssue` | issue-in-workspace + status-belongs-to-this-issue's-type | role check (any member may edit any issue) |
| Documents | document reads/writes | workspace membership | per-document sharing |
| Socket presence | `registerSocketHandlers` | server-derived member identity; per-socket cleanup | rate limiting, revoked membership mid-session |

The right-hand column is the honest part. A guard matrix with blanks is more
useful than a sentence claiming the API is "secured": it tells the next
engineer exactly where to start.
