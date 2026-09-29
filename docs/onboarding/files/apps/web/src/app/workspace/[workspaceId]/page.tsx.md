# `apps/web/src/app/workspace/[workspaceId]/page.tsx`

## What This File Is For

This file renders the main workspace overview page. It is a page-level server component.

Plain-language responsibility:

- fetch workspace data for the overview screen
- choose which parts of the bootstrap payload to highlight
- compose the shared shell and summary cards

## Why This File Matters

This file matters because it shows how the frontend consumes the system's aggregate read model. It is one of the best examples of page composition in the repo.

Broader concepts it teaches:

- server-side data fetching in Next.js
- composing a page from one broad backend payload
- showing cross-module information in one screen

## Key Exports / Main Units

- default export `WorkspaceOverviewPage`
  Async page component that loads the workspace overview and renders it.

Main imported units:

- `getWorkspaceBootstrap(...)`
  Fetches the page data.
- `WorkspaceShell`
  Provides shared navigation and framing.
- `StatCard` and `SectionCard`
  Provide display structure for summary content.

## How It Works

The control flow is simple but important:

1. Read `workspaceId` from route params.
2. Fetch bootstrap data from the API.
3. Render `WorkspaceShell` with `active="overview"`.
4. Use pieces of the bootstrap payload to populate:
- summary stats
- recent activities
- object relations
- documents
- planner items

The page is effectively a projection layer. It does not own domain logic; it chooses which server-provided data is worth showing together.

## How It Connects To Other Files

Inbound relationships:

- Next.js route system renders this file for `/workspace/[workspaceId]`.

Outbound relationships:

- Calls `apps/web/src/lib/api.ts`.
- Uses `apps/web/src/components/workspace-shell.tsx`.
- Depends on backend bootstrap assembly in `apps/api/src/routes/workspaces.ts` and `apps/api/src/data/store.ts`.

Important contracts:

- The page assumes `WorkspaceBootstrap` contains enough data for cross-module overview rendering.
- Any bootstrap shape change can break this page.

## Important Design Choices

- Fetch one broad payload instead of many targeted ones
  Simple to build and easy to read, but heavier and more coupled.
- Keep the page declarative
  Good for readability; it mostly maps data to sections.
- Show cross-module content together
  This reinforces the product idea that work objects connect across modules.

## Things A Junior Dev Should Notice

- This page is a consumer of architecture, not an owner of architecture.
- That means its biggest risks are coupling and assumptions, not deep algorithmic bugs.
- The sections reveal what the product team currently considers important: activity, relations, docs, and planner are all first-class on the overview.
- The route param is awaited because Next passes `params` as a promise in this setup.

## Code Review Lens

- Is the page depending on more bootstrap data than necessary?
- If a new section is added, does it still belong on the overview or should it get its own dedicated fetch?
- Are rendering assumptions safe if some lists are empty?
- Is display logic leaking into business logic territory?

## Common Change Scenarios

- Adding a new overview section
  Also inspect whether the bootstrap payload already contains the needed data or is becoming too broad.
- Changing summary stats
  Also inspect backend derivation logic for counts and snapshots.
- Moving a section to a dedicated screen
  Also inspect whether bootstrap can be slimmed down afterward.

## Suggested Exercises

- Trace the data for the "Unread inbox" stat from UI back to where it is computed.
- Identify one overview section that relies on cross-module behavior.
- Propose a way to make this page less sensitive to bootstrap contract churn.
- Explain why this page is a good example of a server component rather than a client component.

## Observed Facts vs Inference

Observed from code:

- This page fetches `WorkspaceBootstrap` and renders stats plus activity, relation, docs, and planner sections.
- It wraps content in `WorkspaceShell`.

Inference / likely intent:

- The overview page is meant to communicate the "workspace operating system" idea by showing multiple modules together instead of isolating them.
