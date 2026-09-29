# `apps/api/src/routes/workspaces.ts`

## What This File Is For

This file defines HTTP endpoints for workspace-oriented actions. It is an API route module.

Plain-language responsibility:

- list workspaces
- create a workspace
- return the main workspace bootstrap payload
- update workspace settings
- expose invite-related endpoints

## Why This File Matters

This file matters because it contains one of the most important read entry points in the whole app: the bootstrap endpoint the frontend depends on for workspace pages.

Broader concepts it teaches:

- request validation with Zod
- thin controller design
- how page-level aggregated reads are exposed over HTTP

## Key Exports / Main Units

- `workspaceRoutes`
  Fastify plugin that registers workspace endpoints.
- `createWorkspaceSchema`
  Validation schema for workspace creation.
- `updateWorkspaceSchema`
  Validation schema for workspace settings updates.

## How It Works

The handlers are intentionally thin:

- parse path params and request body
- validate input with Zod
- delegate to the store
- return the store result or a simple stub response

The standout endpoint is:

- `GET /api/workspaces/:workspaceId/bootstrap`

That endpoint is important because it gives the frontend one aggregated payload instead of many smaller calls.

## How It Connects To Other Files

Inbound relationships:

- Registered by `apps/api/src/app.ts`.
- Called by `apps/web/src/lib/api.ts`.

Outbound relationships:

- Delegates to `apps/api/src/data/store.ts`.
- Uses shared enums and expectations indirectly through Zod and store responses.

Important contracts:

- The bootstrap response must stay aligned with `WorkspaceBootstrap`.
- Module lists and invite policy values must stay aligned with shared contracts.

## Important Design Choices

- Thin route handlers
  Good for readability and testability.
- Zod at the boundary
  Good reminder that TypeScript alone does not validate requests.
- Invite endpoints currently return stub success payloads
  This keeps the shape moving, but means behavior is not fully implemented.

## Things A Junior Dev Should Notice

- Not every endpoint is equally complete.
- The workspace list/create/bootstrap/update flow is real.
- Invite endpoints are mostly shape placeholders.
- `enabledModules` is validated against a fixed enum array here. If module keys change elsewhere, this file must be updated too.
- Bootstrap is convenient, but it is also a heavy dependency for frontend pages.

## Code Review Lens

- Does the route validate enough, or only superficially?
- Is this handler staying thin, or is business logic starting to leak into it?
- Are stub endpoints clearly marked and safe to call?
- If bootstrap changes, were the consumers updated?
- Are tenant boundaries adequately checked server-side?

## Common Change Scenarios

- Adding a new workspace setting
  Also inspect shared types, frontend settings UI, and store mutation logic.
- Changing module enable/disable behavior
  Also inspect workspace shell navigation and seed module metadata.
- Replacing invite stubs with real behavior
  Also inspect persistence, audit logging, and email/job boundaries.

## Suggested Exercises

- Trace the bootstrap endpoint end-to-end into the frontend overview page.
- Find one place where validation is strong and one place where it is still shallow.
- Identify which endpoints here are real versus placeholder-like.
- Propose one additional invariant this route layer could validate before calling the store.

## Observed Facts vs Inference

Observed from code:

- This file validates create/update inputs with Zod.
- It exposes a bootstrap endpoint used to load workspace data.
- Invite endpoints return success payloads without mutating store state.

Inference / likely intent:

- The author is prioritizing the main workspace-loading path first and leaving invite behavior for later implementation.
