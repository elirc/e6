# `packages/db/prisma/schema.prisma`

## What This File Is For

This file defines the intended relational database model for the application. It is a persistence design file.

Plain-language responsibility:

- describe how the system should be stored in PostgreSQL
- encode constraints and indexes that application code should rely on
- show the "production shape" behind the current in-memory runtime

## Why This File Matters

This file teaches how the product model becomes storage design. It is especially important because the runtime store is still in memory, so this schema is one of the clearest signals of long-term architectural intent.

Broader concepts it teaches:

- multi-tenant modeling
- when to normalize versus when to use `Json`
- how to encode invariants with unique constraints and indexes

## Key Exports / Main Units

There are no JavaScript exports, but the main units are:

- enums such as `WorkspaceRole`, `ChannelKind`, `IssuePriority`
  These make storage-side categorical values explicit.
- core models like `User`, `Workspace`, `WorkspaceMember`
  These define identity and tenancy.
- product models like `Issue`, `Document`, `ActionItem`, `Contact`
  These define business entities.
- generic platform models like `Activity`, `ObjectRelation`, `Module`, `Permission`, `AuditLog`
  These support extensibility and cross-cutting behavior.

## How It Works

The schema is organized around the same major domains as the shared type file:

- identity and membership
- communication
- notifications
- project tracking
- documents
- planner
- contacts
- generic platform metadata

A few structural patterns matter:

- `workspaceId` is repeated broadly to preserve tenant scoping.
- `deletedAt` is used on many user-facing models to support soft deletion.
- Some flexible cross-module concepts are stored as `Json` rather than rigid foreign keys.
- Many models include indexes on `workspaceId` because tenant-scoped reads are expected to be common.

The schema mixes:

- strongly relational parts, such as `WorkspaceMember` and `IssueLabelAssignment`
- flexible application-managed parts, such as `ObjectRelation.fromObject` and `Notification.object`

## How It Connects To Other Files

Inbound relationships:

- This schema is configured by `packages/db/prisma.config.ts`.
- It mirrors many concepts defined in `packages/domain/src/types.ts`.

Outbound relationships:

- No runtime file in the current app uses a Prisma client yet.
- It is the main storage contract future persistence work should follow.

Important contracts:

- If a field is added to a shared type and should be stored, this schema likely needs a matching update.
- If application code relies on uniqueness or referential integrity, the schema should back that up where possible.

## Important Design Choices

- Widespread `workspaceId`
  This strongly emphasizes multi-tenant isolation.
- Flexible `Json` fields for generic references
  This makes modules easier to extend, but moves some integrity checks out of the database.
- Separate join model `IssueLabelAssignment`
  This is more normalized than putting arrays directly on `Issue`.
- Soft delete on many user-facing models
  This suggests recovery and auditability matter more than absolute simplicity.

## Things A Junior Dev Should Notice

- The schema is more ambitious than the current runtime implementation.
- `Permission` and `Module` models exist here, but runtime enforcement is still light.
- Some fields are strings where a future implementation might want richer constraints.
- `Notification.object`, `Activity.object`, and relation endpoints all rely on generic JSON payloads. That is powerful, but also easy to misuse.

## Code Review Lens

- Does the new table or field preserve tenant isolation?
- Should this invariant be enforced by a unique index instead of only in application logic?
- Is a `Json` field being used because it is truly generic, or because the design is still unresolved?
- Are there missing indexes for likely read paths?
- Does this schema change require matching updates in shared types and store logic?

## Common Change Scenarios

- Adding a new business entity
  Also inspect `packages/domain/src/types.ts`, the seed data, and any API route that should expose it.
- Tightening a generic field into a stronger relation
  Also inspect store logic and any frontend code depending on the old flexible shape.
- Adding a permission or role concept
  Also inspect runtime role handling in the API and shared type definitions.

## Suggested Exercises

- List five models that include `workspaceId` and explain why that matters.
- Find one place where the schema is stricter than the current runtime store.
- Find one place where the schema is looser because it uses `Json`.
- Propose a test case for preventing cross-workspace links.

## Observed Facts vs Inference

Observed from code:

- The schema validates successfully.
- Most major business models include `workspaceId`.
- Several cross-module concepts are represented with `Json` fields.

Inference / likely intent:

- The author expects the system to grow into a more production-like persistence layer later.
- The author values extensibility enough to accept some weaker database-level guarantees for generic platform features.
