# `packages/domain/src/types.ts`

## What This File Is For

This file defines the shared TypeScript contracts for the whole application. It is a contract file, not a runtime service.

Plain-language responsibility:

- name the system's core concepts
- shape the payloads passed between frontend and backend
- give the codebase a shared vocabulary

## Why This File Matters

This is one of the highest-leverage files in the repo because many other files silently depend on it. It teaches:

- how product concepts become code contracts
- how shared types reduce duplication
- how a read model like `WorkspaceBootstrap` can simplify frontend rendering while increasing coupling

## Key Exports / Main Units

- `moduleKeys`
  Declares the built-in module identifiers.
- `workspaceRoles`
  Declares the role vocabulary used across membership and permissions.
- Core entity interfaces such as `Workspace`, `WorkspaceMember`, `Issue`, `Document`, `Notification`
  Define the main nouns of the system.
- `ObjectReference`
  Generic way to refer to an object across modules.
- `ObjectRelation`
  Generic cross-object link shape.
- `Activity`
  Generic activity feed item shape.
- `WorkspaceBootstrap`
  Aggregated read model returned to the frontend for workspace pages.

## How It Works

The file is mostly grouped declarations:

- small constant arrays for string-union types
- entity interfaces with shared audit fields
- module snapshot types
- one larger aggregate type for workspace page loading

One important pattern is `AuditFields`. Instead of repeating timestamps and creator fields on every entity, the file factors them into a reusable interface.

Another important pattern is the split between:

- primitive domain entities like `Issue` or `Document`
- aggregate read models like `TrackerSnapshot` and `WorkspaceBootstrap`

That split matters because read models usually exist to make fetching easier, not because they are the "true" domain objects.

## How It Connects To Other Files

Inbound relationships:

- Backend files import these types to type route responses and store state.
- Frontend files import these types to type API responses and UI props.

Outbound relationships:

- It does not call other files.
- It is conceptually paired with `packages/db/prisma/schema.prisma`, which models similar concepts at the storage layer.

Important contracts:

- `WorkspaceBootstrap` must stay aligned with `store.getWorkspaceBootstrap(...)`.
- Entity shapes need to stay believable relative to the Prisma schema.

## Important Design Choices

- Shared contract file instead of per-app duplicate types
  This reduces drift, but also makes changes ripple widely.
- Generic `ObjectReference` and `ObjectRelation`
  This favors extensibility across modules over strong per-module relational typing.
- `WorkspaceBootstrap` as a single page payload
  This simplifies page composition, but can make one contract too central.

## Things A Junior Dev Should Notice

- These are compile-time contracts only. They do not validate runtime input.
- Some invariants are represented only by convention.
- Example: `workspaceId` is present almost everywhere, but TypeScript alone does not guarantee the value is correct.
- `ObjectReference["module"]` includes non-feature namespaces like `"platform"` and `"auth"`, which hints that the cross-object model is meant to be broad.
- The type file contains both durable domain concepts and convenience response shapes. Those are not the same thing.

## Code Review Lens

- Did a type change accidentally widen or narrow a shared contract?
- Does a new field belong on a true entity, or only on an aggregate read model?
- If a type changed here, were runtime validators and store builders updated too?
- Are optional fields truly optional, or are they hiding an incomplete invariant?
- Is a new generic field making the system more flexible at the cost of clarity?

## Common Change Scenarios

- Adding a field to `Issue`
  Also inspect `apps/api/src/data/store.ts`, `apps/api/src/data/seed.ts`, route validators, and any frontend page that renders issues.
- Adding a new module key
  Also inspect navigation in `apps/web/src/components/workspace-shell.tsx`, module metadata in the seed data, and any workspace settings logic.
- Changing `WorkspaceBootstrap`
  Also inspect the workspace overview page, `apps/web/src/lib/api.ts`, and the store method that assembles the bootstrap payload.

## Suggested Exercises

- Find three places where `WorkspaceBootstrap` is relied on directly.
- Identify one invariant that exists in these interfaces but is not enforced at runtime.
- Propose a smaller read model that could replace part of `WorkspaceBootstrap` for a single screen.
- Compare `Issue` here with the Prisma `Issue` model and list two differences.

## Observed Facts vs Inference

Observed from code:

- This file is imported by both backend and frontend code.
- It defines both entity-level types and aggregate snapshot types.
- `workspaceId` is present on nearly every major object.

Inference / likely intent:

- The author wants module interoperability to be easy, which is why generic cross-object types exist.
- The author expects the frontend to rely on typed aggregate payloads rather than assembling complex state client-side.
