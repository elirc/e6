# 01 — map the e6 request

`apps/api/src/app.ts` builds the Fastify app: CORS (`:18-21`), nine route plugins (`:23-31`), then `attachSocketServer` (`:33`). Each route file in `apps/api/src/routes/` parses params, validates the body with Zod, and calls one method on the module-level `store` (`apps/api/src/data/store.ts:549`). `packages/domain/src/types.ts` defines workspace roles and relation-shaped records. `apps/api/src/data/seed.ts` builds one workspace with four users and four members — `member_maya` (owner), `member_jordan` (maintainer), `member_arun` (member), `member_zoe` (guest) — and fixes the acting user as `user_maya` (`seed.ts:745`).

There is no authentication. The auth routes (`apps/api/src/routes/auth.ts`) validate a body and then return the same seeded user and session regardless of the credentials. "Who is calling" therefore means "whoever `state.currentUserId` names", and tests change that field to act as someone else.

## Follow the ownership of state

`MemoryStore` owns a `SeedState` and accepts an optional state in its constructor (`store.ts:50-52`); `createMemoryStore` (`:551`) makes isolated tests. The production path keeps one singleton (`:549`), while tests construct their own stores with explicit seeds and can then mutate the seed directly for before/after assertions. This is dependency injection at a small scale.

`requireMember(workspaceId, roles?)` (`:54-61`) is the shared authorization seam: no member row for the current user → `StoreError(403)`; a role list that excludes the member's role → `StoreError(403)`. `getCurrentMemberId` (`:88-96`) performs the same membership lookup and returns the member ID. Errors without a `statusCode` (plain `Error`) reach Fastify's default handler as 500.

`registerSocketHandlers` (`apps/api/src/realtime/socket-server.ts:24-67`) is a callable registration function. The real `attachSocketServer` (`:9-22`) constructs Socket.IO, creates one `PresenceRegistry` for that server instance, calls the function on each connection, and closes Socket.IO in Fastify's `onClose` hook so tests terminate. Tests pass a fake socket and fake room emitter to the same function, so they exercise the real payload parsing, store lookups, identity derivation and disconnect callback.

`presence-types.ts` describes one entry. `presence-registry.ts` keeps two indexes: entries by `workspaceId:documentId` then socket, and the set of keys each socket owns. `removeSocket` returns every changed document list, including an empty list for the last departure. When debugging a leak, check both indexes: an entry removed from one but not the other makes later cleanup inconsistent.

## Per-endpoint guard matrix

Read this with `apps/api/src/routes/` and `apps/api/src/data/store.ts` open. "Guard" means the store method itself refuses a non-member; routes add none.

| Area | Store entry point | Guard it has now | Guard it still lacks |
|---|---|---|---|
| Workspace list | `listWorkspaces` (`:98`) | filtered to the current user's memberships | - |
| Workspace create | `createWorkspace` (`:105`) | none needed (creator becomes owner) | slug uniqueness |
| Workspace settings | `updateWorkspaceSettings` (`:133`) | `requireMember(ws, ["workspace_owner","workspace_maintainer"])` | - |
| Bootstrap | `getWorkspaceBootstrap` (`:143`) | `getCurrentMemberId` first | per-channel / per-document filtering inside it |
| Inbox list / update | `listNotifications` (`:279`), `updateNotification` (`:295`) | member + recipient predicate (another member's row is 404) | - |
| Channels | `listChannels` (`:184`), `createChannel` (`:189`) | membership | role check on create; private channels get every workspace member |
| Messages | `listMessages` (`:206`), `createMessage` (`:211`) | membership; channel-in-workspace check | per-channel membership; the `clientMessageId` lookup runs **before** the membership check (`:216-227`) |
| Reactions | `addReaction` (`:259`) | membership (after message lookup) | missing message is a plain `Error` → 500 |
| Issue create | `createIssue` (`:330`) | membership; project, type, status-of-type, assignee, labels all scoped first | role check |
| Issue update | `updateIssue` (`:368`) | membership; issue-in-workspace; status-of-this-issue's-type; assignee | role check (any member, including a guest, may edit any issue) |
| Projects | `listProjects` (`:308`), `createProject` (`:313`) | membership; owner/maintainer for create | - |
| Documents | `listDocuments` (`:425`), `listDocumentRevisions` (`:455`) | **none** | membership |
| Document create | `createDocument` (`:429`) | membership | - |
| Planner | `listActionItems` (`:459`), `updateActionItem` (`:485`) | **none** | membership; owner check on update; missing item is a plain `Error` → 500 |
| Planner create | `createActionItem` (`:465`) | membership | `source` is `z.any()` at the route |
| Contacts | `listContacts` (`:500`) | **none** | membership |
| Contact / company create | `createContact` (`:507`), `createCompany` (`:526`) | membership | `companyId` not checked to exist in the workspace |
| Activity, relations | `listActivities` (`:540`), `listRelations` (`:544`) | **none** | membership |
| Socket join | `workspace:join` | `getWorkspaceBootstrap` succeeds | an explicit membership call instead of a full bootstrap |
| Socket presence | `doc:presence` | server-derived member identity; per-socket cleanup | a socket that moves documents stays listed on the old one; no rate limit |

Exercise 7 in [05](05-PRACTICE.md) turns the **none** rows into a characterization test you can run without installing anything. A guard matrix with blanks is more useful than a sentence claiming the API is "secured": it tells the next engineer exactly where to start.
