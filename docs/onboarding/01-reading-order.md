# Recommended Reading Order

This reading path is designed for a junior developer who wants to understand the system in layers instead of bouncing randomly between files.

## Stage 1: Learn The Product Vocabulary

Read:

- `packages/domain/src/types.ts`
- `packages/db/prisma/schema.prisma`

Why this stage comes first:

- It is hard to reason about behavior if you do not know the shared nouns.
- These files tell you what the system believes exists: workspaces, members, modules, issues, documents, notifications, relations, and activities.

What to learn:

- Which concepts are first-class in the product model.
- Which invariants are encoded in types versus in the database schema.
- How multi-tenancy is expressed.

After this stage, you should understand:

- what the major entities are
- why `workspaceId` appears everywhere
- why cross-module links and activity feeds are central to the design

## Stage 2: Learn The Runtime Boundaries

Read:

- `apps/api/src/app.ts`
- `apps/api/src/index.ts`
- `apps/web/src/lib/api.ts`
- `apps/worker/src/index.ts`

Why this stage comes next:

- Before diving into business logic, it helps to see how processes start and how they talk to each other.

What to learn:

- Where the API is composed.
- Where the web app gets its data.
- Why a worker exists even though it is small today.

After this stage, you should understand:

- what runs in the API process
- what runs in the web process
- what kinds of work are intended to happen outside request/response handling

## Stage 3: Learn The Real Source Of Behavior

Read:

- `apps/api/src/data/store.ts`
- `apps/api/src/data/seed.ts`
- `apps/api/src/data/store-error.ts`
- `apps/api/tests/security.test.ts`

Why this stage comes before route files:

- In this repo, routes are mostly adapters.
- The store is where the meaningful behavior lives today.

What to learn:

- How the in-memory state is shaped.
- Which methods are simple reads versus writes with side effects.
- Where derived behavior happens.

After this stage, you should understand:

- how workspace bootstrap is assembled
- how create/update mutations work
- why issue assignment has planner implications

## Stage 4: Learn The Main Entry Points

Read:

- `apps/api/src/routes/workspaces.ts`
- `apps/api/src/routes/tracker.ts`
- `apps/api/src/routes/chat.ts`
- `apps/api/src/realtime/socket-server.ts`
- `apps/api/src/realtime/presence-registry.ts`
- `apps/api/tests/boundaries.test.ts`

Why this stage comes now:

- Once you know the underlying store behavior, route files become easier to read as boundary translators.

What to learn:

- How request validation is handled with Zod.
- Which endpoints are thin adapters versus which ones expose important product flows.
- How socket events differ from HTTP handlers.

After this stage, you should understand:

- how a workspace page gets its data
- how issue writes enter the system
- how chat messages can be created through realtime flow

## Stage 5: Learn The Frontend Composition Pattern

Read:

- `apps/web/src/components/workspace-shell.tsx`
- `apps/web/src/app/workspace/[workspaceId]/page.tsx`

Optional follow-up:

- `apps/web/src/app/workspace/[workspaceId]/tracker/page.tsx`
- `apps/web/src/app/page.tsx`

Why this stage comes last:

- The frontend becomes much easier to read once you already understand the payloads it receives.

What to learn:

- How page-level server components fetch data.
- Why there is a shared shell component.
- How one bootstrap payload is reused across multiple screens.

After this stage, you should understand:

- how the UI is composed from backend data
- where presentation ends and data-fetching begins
- why changes to shared contracts can break many screens at once

## Suggested Tracing Exercises

### Exercise 1: Trace One Workspace Page Load

Start at:

- `apps/web/src/app/workspace/[workspaceId]/page.tsx`

Trace through:

- `apps/web/src/lib/api.ts`
- `apps/api/src/routes/workspaces.ts`
- `apps/api/src/data/store.ts`

Goal:

- Understand how one user-facing page turns into an aggregated server response.

### Exercise 2: Trace One Issue Update Into Planner State

Start at:

- `apps/api/src/routes/tracker.ts`

Trace through:

- `apps/api/src/data/store.ts`

Goal:

- Find where an issue assignment can create or update an action item.
- Write down the exact condition that triggers that side effect.

### Exercise 3: Trace One Chat Message Through Realtime Flow

Start at:

- `apps/api/src/realtime/socket-server.ts`

Trace through:

- `apps/api/src/data/store.ts`

Goal:

- Notice how the socket layer delegates to store logic instead of inventing separate message behavior.

### Exercise 4: Trace A Workspace Membership Check

Start at:

- `apps/api/src/routes/workspaces.ts`
- `apps/api/src/realtime/socket-server.ts`

Trace through:

- `apps/api/src/data/store.ts`

Goal:

- Compare how the code currently proves a user belongs to a workspace: `requireMember` (`store.ts:54-61`), `getCurrentMemberId` (`:88-96`), and the socket join's use of `getWorkspaceBootstrap` (`socket-server.ts:29`).
- Find the store methods that call neither. (There are seven; `astraupskill/01-CODEBASE-MAP.md` lists them.)
- Note where the "current user" comes from (`seed.ts:745`) and whether that proof would be strong enough in a production system.
