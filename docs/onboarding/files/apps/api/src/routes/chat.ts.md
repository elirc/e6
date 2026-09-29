# `apps/api/src/routes/chat.ts`

## What This File Is For

This file defines chat-related HTTP endpoints. It is an API route module.

Plain-language responsibility:

- list channels
- create channels
- list channel messages
- create messages
- add reactions

## Why This File Matters

This file is important because chat has both HTTP and realtime entry paths. Studying it helps a junior developer learn how one domain can be reached from more than one transport layer.

Broader concepts it teaches:

- validation at the HTTP boundary
- idempotency-friendly message creation inputs
- coordination between chat state and other platform state

## Key Exports / Main Units

- `chatRoutes`
  Fastify plugin registering chat endpoints.

Important handlers inside it:

- channel list/create
- message list/create
- reaction create

## How It Works

The pattern is the same as other route files:

1. Read route params like `workspaceId` and `channelId`.
2. Validate request bodies with Zod.
3. Delegate to the store.

The message-create handler is especially worth noticing because it accepts:

- `mentions`
- `threadId`
- `clientMessageId`

That means the transport layer already anticipates threaded messaging and idempotent or optimistic clients.

## How It Connects To Other Files

Inbound relationships:

- Registered by `apps/api/src/app.ts`.

Outbound relationships:

- Delegates to `apps/api/src/data/store.ts`.
- The same message domain is also used by `apps/api/src/realtime/socket-server.ts`.
- Frontend chat pages eventually consume the data exposed here.

Important contracts:

- Message creation through HTTP should stay consistent with message creation through sockets.
- `clientMessageId` only helps if store logic continues honoring it.

## Important Design Choices

- Keep chat routes thin and let store logic own mutations
  This reduces duplication between HTTP and realtime paths.
- Accept client-generated IDs for dedupe
  Helpful for optimistic UI or retry scenarios.
- Separate reactions into their own endpoint
  Simple, explicit boundary for a small mutation.

## Things A Junior Dev Should Notice

- There is no explicit read/unread mutation route here, even though unread state exists in the product model.
- Message creation is more than "append a row"; store logic also updates activity and unread counts.
- Channel creation currently auto-includes workspace members according to store behavior, not route behavior.

## Code Review Lens

- Does a new endpoint duplicate logic already reachable through sockets?
- Is message creation still idempotent under retries?
- Are message and reaction operations constrained to the right workspace?
- Are mentions, threads, and channel membership relationships being validated deeply enough?

## Common Change Scenarios

- Adding message edit/delete behavior
  Also inspect activity, unread state, and socket fanout implications.
- Adding thread-specific behavior
  Also inspect store data shape and any realtime event payloads.
- Adding mark-read functionality
  Also inspect unread summary logic and bootstrap payloads.

## Suggested Exercises

- Trace a chat message from HTTP request validation to store mutation.
- Compare the HTTP message-create path with the socket `chat:send` path.
- Identify one consistency rule chat routes currently rely on the store to enforce.
- Propose a test for `clientMessageId` dedupe.

## Observed Facts vs Inference

Observed from code:

- This file exposes channel, message, and reaction endpoints.
- Message creation accepts `clientMessageId`.
- Mutations delegate to the store.

Inference / likely intent:

- The author wants the same underlying chat rules to work across both traditional request/response and realtime transports.
