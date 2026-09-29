# `apps/api/src/realtime/socket-server.ts`

## What This File Is For

This file wires up the realtime server. It is a websocket/event adapter.

Plain-language responsibility:

- create Socket.IO event handlers
- join sockets to workspace-scoped rooms
- translate socket events into store mutations or broadcasts
- keep a small in-memory presence map for documents

## Why This File Matters

Realtime code is a different execution model from normal HTTP requests, and juniors often find that shift confusing. This file is important because it teaches where that boundary lives in this repo.

Broader concepts it teaches:

- room-based scoping
- callback acknowledgements
- using shared domain logic from multiple entry points

## Key Exports / Main Units

- `attachSocketServer(app)`
  Attaches Socket.IO to the Fastify server and registers event handlers.
- `PresenceEntry`
  Local event payload shape for document presence.
- `presenceByDocument`
  In-memory map tracking presence per workspace/document pair.

## How It Works

The function creates a Socket.IO server on top of the Fastify HTTP server, then handles three main flows:

- `workspace:join`
  Calls `store.getWorkspaceBootstrap(...)` as a lightweight membership/access check, then joins a room named `workspace:<id>`.
- `chat:send`
  Delegates message creation to the store, then broadcasts the resulting message to the workspace room.
- `doc:presence`
  Updates an in-memory presence map and broadcasts current presence entries to the workspace room.

The important idea is that the socket layer does not invent separate chat logic. It delegates to `store.createMessage(...)`.

## How It Connects To Other Files

Inbound relationships:

- `apps/api/src/app.ts` calls `attachSocketServer(...)`.

Outbound relationships:

- Depends on `apps/api/src/data/store.ts` for actual message creation and workspace checks.

Important contracts:

- Workspace room names must stay consistent.
- Socket payloads must match what the rest of the client/server flow expects.

## Important Design Choices

- Workspace-scoped rooms
  Good default for multi-tenant fanout.
- Callback-based acknowledgements
  Helpful for clients that need success/failure feedback.
- Reuse store logic
  Avoids duplicating chat behavior between HTTP and websocket paths.
- Local in-memory presence map
  Simple for a demo, but not sufficient for multi-instance deployment.

## Things A Junior Dev Should Notice

- The current membership check is indirect. It relies on `getWorkspaceBootstrap(...)` succeeding.
- That may be acceptable in a demo, but it is thinner than a real auth boundary.
- Presence cleanup is a likely weak spot.
- On disconnect, the code deletes empty maps but does not clearly remove the disconnected member's presence entry.
- Broadcast scope matters a lot here. A room mistake can become a data leak.

## Code Review Lens

- Does every emitted event stay inside the correct workspace scope?
- Is socket-originated behavior using the same business rules as HTTP behavior?
- Are retries or reconnects handled safely?
- Is presence state cleaned up correctly?
- Are callback errors useful and safe?

## Common Change Scenarios

- Adding a new socket event
  Also inspect whether the behavior already exists in store logic and whether room scoping is correct.
- Strengthening auth for room joins
  Also inspect route-level auth patterns and caller identity flow.
- Improving presence handling
  Also inspect worker or cache design if presence should survive across processes.

## Suggested Exercises

- Trace one `chat:send` event from socket handler to final broadcast.
- Identify exactly how a workspace room name is constructed.
- Find one reason the current disconnect handling could leave stale presence behind.
- Propose how you would test that one workspace never receives another workspace's broadcast.

## Observed Facts vs Inference

Observed from code:

- This file handles workspace join, chat send, document presence, and disconnect cleanup.
- It delegates message creation to the store.

Inference / likely intent:

- The author wants websocket behavior to remain thin and reuse domain logic where possible.
- Presence handling is likely a placeholder for a more robust future design.
