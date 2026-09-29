# `apps/api/src/data/store.ts`

## What This File Is For

This file implements the in-memory domain store for the running app. It is the closest thing this repo currently has to a domain service layer.

Plain-language responsibility:

- hold server-side state
- expose read models for routes
- perform writes and derived updates
- enforce a small amount of business behavior

## Why This File Matters

This is arguably the most important backend file to study because many meaningful behaviors live here instead of in the routes.

Broader concepts it teaches:

- centralizing mutation logic
- separating transport validation from business behavior
- handling derived state and side effects

## Key Exports / Main Units

- `MemoryStore`
  Class that owns mutable in-memory state and exposes read/write methods.
- `store`
  Singleton instance used by routes and realtime handlers.
- `deriveInboxSummary`
  Small helper that calculates unread/archive counts for a member.
- `stamp`
  Helper for generating audit-style timestamps and creator fields.

## How It Works

The class starts with `createSeedState()` and mutates that state in memory over time.

Read behavior examples:

- `getWorkspaceBootstrap(...)`
  Aggregates many module slices into one frontend-friendly response.
- `getTrackerSnapshot(...)`
  Builds the tracker read model.
- `listNotifications(...)`
  Filters notifications by current member and optional query filters.

Write behavior examples:

- `createWorkspace(...)`
  Creates both a workspace and an owner membership.
- `createMessage(...)`
  Supports idempotency via `clientMessageId`, mutates unread counts, and appends an activity event.
- `createIssue(...)` and `updateIssue(...)`
  Delegate to `ensureActionItemForIssue(...)` to maintain a planner-side invariant.

The most important branch is `ensureActionItemForIssue(...)`. It encodes a cross-module rule:

- only assigned issues in a `todo` status category trigger action-item creation
- repeated events should update existing derived state instead of duplicating it

## How It Connects To Other Files

Inbound relationships:

- Route files call store methods after validating request input.
- `apps/api/src/realtime/socket-server.ts` calls store methods for socket-originated events.

Outbound relationships:

- Depends on `apps/api/src/data/seed.ts` for initial state.
- Depends on shared types from `packages/domain/src/types.ts`.

Important contracts:

- `getWorkspaceBootstrap(...)` must remain aligned with frontend expectations.
- `getCurrentMemberId(...)` is part of the current workspace access story.
- Store methods assume the singleton instance is the source of truth for the running process.

## Important Design Choices

- Singleton in-memory store
  Very simple for a demo, but not durable or horizontally scalable.
- Routes are thin, store is thicker
  Good for centralizing logic, but can make this file become too large over time.
- Aggregate read methods like `getWorkspaceBootstrap(...)`
  Helpful for frontend simplicity, but they create broad coupling.
- Derived write logic in the same class
  Easy to follow in one place, but requires discipline to keep invariants consistent.

## Things A Junior Dev Should Notice

- Many methods rely on `getCurrentMemberId(...)`, which means caller identity is implied rather than explicitly passed through every boundary.
- Some methods only validate existence, not deeper semantics.
- Example: a route may validate that `statusId` is a string, but the store is where semantic checks would need to live.
- This class mutates arrays directly. That is fine here, but it means order and duplication bugs are easy to introduce.
- `createMessage(...)` updates both chat state and activity state, so it is a multi-subsystem write.

## Code Review Lens

- Does a write update all related state?
- Is idempotency preserved for retried or repeated requests?
- Can the caller accidentally touch data from another workspace?
- Are helper methods staying focused, or is the store turning into a grab bag?
- Are broad aggregate responses still understandable and testable?

## Common Change Scenarios

- Adding a new field to a bootstrap response
  Also inspect the shared types and the frontend pages consuming that field.
- Changing issue-assignment behavior
  Also inspect tracker routes, planner UI, and seeded examples that assume the current invariant.
- Adding a new write path for messages
  Also inspect socket handlers and any unread/activity side effects.
- Replacing memory storage with database-backed repositories
  Also inspect route contracts, tests, and any code relying on mutation order.

## Suggested Exercises

- Trace how `createIssue(...)` can lead to planner changes.
- Trace how `createMessage(...)` affects both chat and activity data.
- Identify one method that is purely a read model builder and one that is a true business mutation.
- Propose a test for preventing duplicate action items on repeated assignment events.

## Observed Facts vs Inference

Observed from code:

- This file owns workspace bootstrap assembly, message creation, issue creation/update, and action-item derivation.
- It is stateful and mutable.
- Routes and socket handlers both depend on it.

Inference / likely intent:

- The author wants one central place for product behavior until a more formal service/repository split becomes necessary.
- This file is a likely future refactor boundary once real persistence and tests are introduced.
