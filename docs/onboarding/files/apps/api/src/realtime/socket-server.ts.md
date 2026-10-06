# `apps/api/src/realtime/socket-server.ts`

## What This File Is For

The Socket.IO adapter. It joins sockets to workspace rooms, creates chat messages through the store, and broadcasts document presence. Presence state itself lives in `presence-registry.ts`; the entry type is in `presence-types.ts`.

## Key Exports / Main Units

- `attachSocketServer(app)` (lines 9-22) — creates a Socket.IO `Server` on Fastify's HTTP server with `cors: { origin: true }`, creates one `PresenceRegistry`, registers handlers on every connection, and closes Socket.IO from Fastify's `onClose` hook so `app.close()` (and tests) terminate.
- `registerSocketHandlers(io, socket, store, presence)` (`:24-67`) — the handler registration, exported so tests can drive it with a fake socket and fake room emitter (`apps/api/tests/boundaries.test.ts:56-94`).
- `respond(callback, payload)` (`:5-7`) — calls the acknowledgment only if it is a function, so a client that sends no callback (or a non-function) cannot crash the handler.

## How It Works

- `workspace:join` (`:25-35`): inside `try`, requires a non-empty string `workspaceId`, calls `store.getWorkspaceBootstrap(workspaceId)` as the membership check (throws 403-style `StoreError` for a non-member), awaits `socket.join("workspace:<id>")`, acknowledges `{ ok: true }`. Any error acknowledges `{ ok: false, message }`.
- `chat:send` (`:37-47`): validates `workspaceId`, `channelId` and a non-blank `body`, calls `store.createMessage` (which checks membership and that the channel is in the workspace), broadcasts `chat:message` to the room, acknowledges with the message.
- `doc:presence` (`:49-60`): validates IDs, derives `memberId` from `store.getCurrentMemberId` (a `memberId` in the payload is ignored), checks the document exists in the workspace, validates an optional finite `{ x, y }` cursor, then broadcasts `presence.upsert(socket.id, entry)`. Any failure emits `doc:error` to that socket only.
- `disconnect` (`:62-66`): `presence.removeSocket(socket.id)` returns every document list this socket was on, and each is broadcast — including an empty list when the last viewer leaves.

## Things A Junior Dev Should Notice

- The handler reuses store logic rather than duplicating it, so socket and HTTP paths share the same guards (and the same gaps).
- A duplicate `clientMessageId` returns the earlier message, but `chat:send` still broadcasts it again.
- `PresenceRegistry.upsert` never removes a socket from a document it announced earlier, so a tab that moves from document A to B stays listed on A until it disconnects.
- Membership is checked at join time only. Nothing removes a socket from a room if the member is later removed.
- HTTP CORS uses `config.origin` (`apps/api/src/app.ts:18-21`); Socket.IO accepts any origin.
- Presence is per process; there is no Socket.IO adapter for multiple instances.

## Exercise

With `PresenceRegistry` alone (no install needed), upsert one socket on two documents and call `removeSocket`. Predict how many change entries come back before you run it, then decide how `upsert` should behave instead.
