# Codebase Map

## What Kind Of Application This Is

This repository is a small full-stack monorepo for a workspace-centric team collaboration product. It includes:

- a React/Next.js web app for the user interface
- a Fastify API for HTTP endpoints
- a Socket.IO server for realtime behavior
- a worker process for background-job style polling
- shared TypeScript contracts for data shapes
- a Prisma schema describing the intended PostgreSQL data model

Observed from code:

- The running app is currently backed by an in-memory store, not a real database.
- The product model is intentionally broad: chat, tracker, docs, planner, contacts, notifications, relations, and activity all exist in the shared types and schema.

Inference / likely intent:

- This codebase is meant as a foundation for a larger modular product, not a finished production system.
- The author is optimizing for a clear architectural skeleton first, with persistence and deeper auth likely to come later.

## Major Architectural Layers

### Shared Contracts

- `packages/domain/src/types.ts`
- Defines the core vocabulary used by both frontend and backend.
- This is where concepts like `Workspace`, `Issue`, `Notification`, and `WorkspaceBootstrap` are named and shaped.

### Persistence Model

- `packages/db/prisma/schema.prisma`
- Describes the relational design the in-memory runtime is expected to grow into.
- Important because it encodes intended invariants such as `workspaceId` on almost every model and unique constraints like `(workspaceId, identifier)` for issues.

### API Composition

- `apps/api/src/app.ts`
- Registers route slices and attaches the realtime server.
- This is the main place where HTTP concerns, CORS, and module boundaries come together.

### Domain Runtime / Business Logic

- `apps/api/src/data/store.ts`
- `apps/api/src/data/seed.ts`
- The store is the real center of behavior today.
- Routes are intentionally thin; the store owns most mutation logic and derived state behavior.

### API Entry Points

- `apps/api/src/routes/*.ts`
- Each route file represents a product module or platform boundary.
- Validation happens here with Zod before the request reaches store logic.

### Realtime Boundary

- `apps/api/src/realtime/socket-server.ts`
- Handles workspace room joins, message fanout, and document presence.
- This is separate from HTTP routes, which is an important mental model for juniors.

### Frontend Data Boundary

- `apps/web/src/lib/api.ts`
- The web app talks to the API through a very small typed fetch layer.
- That keeps server components from knowing endpoint URL details directly.

### Frontend Composition

- `apps/web/src/components/workspace-shell.tsx`
- `apps/web/src/app/workspace/[workspaceId]/page.tsx`
- The web app is structured around page-level server components that fetch data and render a shared shell.

### Background Work

- `apps/worker/src/index.ts`
- This is a very small worker today, but it shows an intended runtime boundary for notifications, indexing, and email work.

## Major Runtime Boundaries

These boundaries are worth keeping separate in your head because bugs often come from confusing them:

- UI boundary: React server components render data already fetched from the API.
- API boundary: Fastify routes validate inputs and translate requests into store operations.
- Domain boundary: the in-memory store owns the current server-side state and derived behaviors.
- Realtime boundary: Socket.IO pushes events outside the normal request/response flow.
- Persistence boundary: Prisma schema defines intended long-term storage, even though runtime persistence is not wired yet.
- Background jobs boundary: worker logic represents work that should not block user requests.

## Important Directories

### `apps/api/src`

- Owns backend runtime behavior.
- Good subdirectories:
- `routes/`: product-facing HTTP entry points.
- `data/`: current server-side source of truth.
- `realtime/`: websocket behavior.

### `apps/web/src`

- Owns user-facing rendering.
- Good subdirectories:
- `app/`: page-level composition and route entry points.
- `components/`: reusable UI pieces.
- `lib/`: integration utilities such as API helpers.

### `apps/worker/src`

- Owns background process behavior.
- Small today, but useful because it makes "not everything belongs in the API" explicit.

### `packages/domain/src`

- Owns shared contracts.
- If two parts of the system disagree about what an `Issue` looks like, start here.

### `packages/db/prisma`

- Owns persistence design.
- When making data model changes, this directory is where storage intent becomes explicit.

## How Data Flows Through The App

### Read Flow: Opening A Workspace Page

1. A user opens `/workspace/[workspaceId]` in the Next app.
2. The page component calls `getWorkspaceBootstrap(...)` from `apps/web/src/lib/api.ts`.
3. The request hits `GET /api/workspaces/:workspaceId/bootstrap` in `apps/api/src/routes/workspaces.ts`.
4. That route delegates to `store.getWorkspaceBootstrap(...)`.
5. The store aggregates many module snapshots into one response.
6. The page renders cards, lists, and navigation from that bootstrap payload.

What this teaches:

- The frontend is mostly a composition layer.
- The store is where multiple subsystems are stitched together.
- The bootstrap contract is a high-leverage dependency because many UI surfaces rely on it.

### Write Flow: Creating Or Updating An Issue

1. A request hits tracker routes in `apps/api/src/routes/tracker.ts`.
2. Zod validates the request body.
3. The route calls `store.createIssue(...)` or `store.updateIssue(...)`.
4. `store.ensureActionItemForIssue(...)` may create a planner action item as a derived side effect.
5. Later reads of planner or bootstrap data expose that derived state.

What this teaches:

- Business rules are not only "save the thing." Some writes trigger related writes.
- Derived side effects are a hotspot for duplicates, stale state, and hidden coupling.

### Realtime Flow: Sending A Chat Message

1. A socket client joins a workspace room through `workspace:join`.
2. A client emits `chat:send`.
3. The socket server delegates to `store.createMessage(...)`.
4. The message is stored and a workspace-scoped event is broadcast.

What this teaches:

- Realtime code still relies on normal domain logic.
- Avoid duplicating "how messages are created" in both HTTP and socket layers.

## Key Concepts And Invariants

- Workspace scoping is the main isolation mechanism.
- Nearly every meaningful object includes `workspaceId`.
- Shared contracts are important because the frontend and backend depend on the same shapes.
- `WorkspaceBootstrap` is a convenience read model, not a primitive domain entity.
- Cross-module linking is a first-class idea.
- `ObjectReference`, `ObjectRelation`, and `Activity` exist so modules can connect without each one inventing a custom pattern.
- Some state is derived, not directly entered by users.
- Example: assigning an issue in a `todo`-like status may create a planner action item.
- Realtime communication is workspace-scoped.
- Socket rooms are named by workspace and used for chat and presence events.

## Where A Junior Dev Should Be Careful

- Do not assume the Prisma schema and runtime store are fully aligned; they represent two layers with different maturity levels.
- When changing shared types, check both API and frontend code. Type changes ripple quickly.
- When changing store mutations, look for hidden derived behaviors like action item creation or unread count updates.
- Realtime membership checks are shallow right now. Be careful not to accidentally widen access when touching socket code.
- Bootstrap payload changes are risky because many screens depend on the same response shape.

## Big Picture Risks / Complexity Hotspots

- The bootstrap endpoint can become too large or too coupled if every new screen depends on it.
- The in-memory store mixes state storage and business rules. That is fine for a demo, but it can become hard to test or scale if allowed to grow unchecked.
- Realtime presence cleanup is a subtle area. Disconnect handling is easy to get wrong.
- Permissions are modeled in types and schema, but runtime enforcement is still light. That gap matters.
- The relational schema uses flexible `Json` fields for generic references. That increases extensibility, but it also means some integrity rules are pushed out of the database and into application code.
