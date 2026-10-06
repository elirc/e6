# `apps/api/src/routes/tracker.ts`

## What This File Is For

This file defines tracker-related HTTP endpoints. It is an API route module for project and issue flows.

Plain-language responsibility:

- list and create projects
- read tracker snapshots
- create issues
- update issues

## Why This File Matters

This file is important because tracker mutations are where one of the codebase's clearest cross-module side effects happens: issue writes can lead to planner changes.

Broader concepts it teaches:

- feature-specific request validation
- delegating to shared domain logic
- how write flows trigger derived behavior

## Key Exports / Main Units

- `trackerRoutes`
  Fastify plugin registering tracker endpoints.

Important handlers inside it:

- project list/create
- issue snapshot read
- issue create
- issue patch

## How It Works

Each handler follows the same pattern:

1. Read `workspaceId` from route params.
2. Validate the body with Zod when relevant.
3. Delegate to the store.

The interesting part is not the route code itself but what it activates:

- `store.createIssue(...)`
- `store.updateIssue(...)`

Those methods can trigger `ensureActionItemForIssue(...)`, which means tracker writes have planner consequences.

## How It Connects To Other Files

Inbound relationships:

- Registered by `apps/api/src/app.ts`.

Outbound relationships:

- Delegates to `apps/api/src/data/store.ts`.
- Supplies data later rendered by tracker-related frontend pages.

Important contracts:

- Request body fields like `statusId`, `issueTypeId`, and `assigneeMemberId` must make sense relative to store state.
- The tracker snapshot response needs to stay aligned with frontend expectations.

## Important Design Choices

- Thin route design
  Makes the controller easy to scan and keeps logic centralized elsewhere.
- Snapshot-style read for `/tracker/issues`
  Returns more than just issues so the frontend can render board context too.
- Partial patch endpoint
  Keeps updates simple, but also means some semantic checks are easy to forget.

## Things A Junior Dev Should Notice

- Zod validates shapes, not deeper semantics. The semantic checks live in the store: `createIssue` resolves project, issue type, status-of-type, assignee and labels against the workspace before writing (`apps/api/src/data/store.ts:335-343`), and `updateIssue` checks the status belongs to the issue's own type (`:379`).
- The route itself enforces nothing; membership comes from the store. Only `createProject` checks a role (owner/maintainer, `store.ts:314`). Any member, including a guest, may create or edit issues.
- `.parse(request.body)` throws a `ZodError` with no `statusCode`, and the app has no error handler, so a malformed body returns 500 rather than 400.
- The PATCH schema (lines 46-51) makes every field optional with no null, so an issue cannot be unassigned through the API.
- If tracker logic becomes more complex, the store may need a more explicit service split.

## Code Review Lens

- Are route-level validators sufficient for the risk of the endpoint?
- Should any semantic validation move into a dedicated service or the store?
- Does a new field change require corresponding snapshot or UI updates?
- Could repeated or reordered tracker writes create duplicate derived planner items?

## Common Change Scenarios

- Adding search, filter, or sort to tracker reads
  Also inspect store read methods and frontend rendering assumptions.
- Adding more mutable fields to issue updates
  Also inspect derived behavior and whether partial updates remain safe.
- Adding workflow rules
  Also inspect issue statuses in shared types, seed data, and future persistence constraints.

## Suggested Exercises

- Trace a `POST /tracker/issues` request into planner state changes.
- Identify one semantic validation that this route does not perform today.
- Explain why `getTrackerSnapshot(...)` is more useful to the UI than a plain issue list.
- Propose a regression test for duplicate action-item creation.
