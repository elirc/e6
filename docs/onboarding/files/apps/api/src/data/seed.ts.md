# `apps/api/src/data/seed.ts`

## What This File Is For

This file creates the initial in-memory dataset used by the running app. It is seed data plus a few small construction helpers.

Plain-language responsibility:

- define the demo workspace and its objects
- provide realistic examples of how different modules connect
- make the runtime store start in a usable state

## Why This File Matters

This file is important because it reveals how the system is expected to behave through example data. It teaches:

- what a "normal" workspace looks like in this app
- how modules relate to each other
- what invariants the rest of the code assumes about IDs, relations, and module data

## Key Exports / Main Units

- `SeedState`
  Type describing the full in-memory store state.
- `makeObjectRef(...)`
  Helper for creating generic cross-module references.
- `createSeedState()`
  Builds the full initial dataset used by `MemoryStore`.

## How It Works

The file builds a connected object graph in stages:

1. Define users and workspace membership.
2. Define projects, issue types, statuses, and labels.
3. Define issues and related comments.
4. Define documents, revisions, and inline comments.
5. Define contacts and companies.
6. Define planner items, channels, threads, messages, notifications, relations, and activities.
7. Return one large `SeedState` object.

The structure is not random. It intentionally includes:

- cross-module links
- unread and archived notification examples
- activity entries
- planner items derived from other object types

That makes the UI and store behavior easier to exercise.

## How It Connects To Other Files

Inbound relationships:

- `apps/api/src/data/store.ts` uses `createSeedState()` to initialize the in-memory store.

Outbound relationships:

- Depends on shared domain types.
- Provides example data that frontend pages ultimately render through the store.

Important contracts:

- Hardcoded IDs in this file are referenced by business logic elsewhere.
- Module definitions here help drive navigation and bootstrap payloads.

## Important Design Choices

- Use realistic, connected sample data instead of minimal fake placeholders
  This makes architectural relationships much easier to understand.
- Keep object references generic with `makeObjectRef(...)`
  This reinforces the cross-module design.
- Seed one workspace deeply rather than many shallow workspaces
  That gives better demo coverage, but less direct testing of multi-tenant edge cases.

## Things A Junior Dev Should Notice

- The seed data is doing double duty: demo content and architectural example.
- Many IDs are semantically named rather than random. That makes tracing flows easier.
- Some product ideas appear here before they are fully implemented everywhere.
- Example: permissions are represented in module definitions, but not fully enforced at runtime.

## Code Review Lens

- If seed data changes, will existing pages or store assumptions break?
- Are cross-module references still coherent after edits?
- Are seeded examples still representative of the product's intended flows?
- Did a change accidentally remove the only example of a particular edge case, such as archived notifications?

## Common Change Scenarios

- Adding a new module or object type
  Also inspect shared types, workspace navigation, and bootstrap assembly.
- Adding a new relationship example
  Also inspect the relation and activity rendering on the frontend.
- Changing seeded statuses or issue categories
  Also inspect action-item derivation logic in the store.

## Suggested Exercises

- Pick one seeded issue and trace every place it is referenced.
- Find one seeded object that appears in both relations and activity.
- Explain why `makeObjectRef(...)` is useful in this codebase.
- Identify one important product concept that is present in the seed but only partially implemented elsewhere.

## Observed Facts vs Inference

Observed from code:

- This file creates one workspace with users, issues, docs, chat, planner items, contacts, relations, and activities.
- It exports a helper for generic object references.

Inference / likely intent:

- The author wants a single demo workspace rich enough to teach the system's cross-module model.
