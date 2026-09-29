# `apps/web/src/components/workspace-shell.tsx`

## What This File Is For

This file defines the shared workspace layout used by module pages. It is a UI composition component.

Plain-language responsibility:

- render the persistent workspace sidebar
- render shared topbar branding and current-user information
- provide consistent navigation between module pages
- frame page-specific content through `children`

## Why This File Matters

This file is important because it teaches how the frontend is organized around a shared shell rather than each page reinventing structure. It also shows how backend module data influences UI navigation.

Broader concepts it teaches:

- composition through `children`
- page-shell reuse
- mapping product module concepts into navigation

## Key Exports / Main Units

- `WorkspaceShell`
  Main shared component used by workspace pages.
- `navOrder`
  Defines navigation order and route construction for module pages.
- `WorkspaceShellProps`
  Makes the shell depend on both the active section and a full `WorkspaceBootstrap`.

## How It Works

The component takes:

- `active`
  Which nav item should appear selected.
- `bootstrap`
  Shared workspace data used for branding, user identity, inbox counts, and module descriptions.
- `children`
  The page-specific body.

It then renders:

- a sidebar with workspace brand and nav links
- a footer-like module summary list
- a topbar with workspace and user information
- the child page content inside the main area

The shell is intentionally dumb about business logic. It does not fetch data itself; it receives already-fetched data.

## How It Connects To Other Files

Inbound relationships:

- Workspace pages like `apps/web/src/app/workspace/[workspaceId]/page.tsx` render this component.

Outbound relationships:

- Depends on `WorkspaceBootstrap` from shared types.
- Uses `next/link` for navigation.

Important contracts:

- `active` must line up with known nav keys.
- The bootstrap payload must contain workspace, inbox, user, and module information the shell expects.

## Important Design Choices

- Shared shell component instead of duplicated page wrappers
  Good for consistency and maintainability.
- Explicit `active` prop instead of inferring from router state
  Simple and predictable, though slightly manual.
- Depend on `WorkspaceBootstrap`
  Convenient, but couples layout concerns to a broad payload.

## Things A Junior Dev Should Notice

- Only the inbox navigation item shows a numeric badge right now.
- Module descriptions are rendered from backend-provided metadata, which means navigation and backend contracts are partially linked.
- Because the shell expects a broad bootstrap object, seemingly small backend changes can affect every workspace page.

## Code Review Lens

- Is this component staying focused on shared layout rather than page-specific rendering?
- Are new navigation items aligned with backend module metadata?
- Is the shell taking more data than it truly needs?
- Would a layout change accidentally break many pages at once?

## Common Change Scenarios

- Adding a new module to navigation
  Also inspect shared module keys, seed module definitions, workspace settings, and route/page creation.
- Changing shell branding or counts
  Also inspect bootstrap assembly and whether the needed data belongs in the shared payload.
- Splitting bootstrap into smaller page-specific payloads
  Also inspect every page using this shell.

## Suggested Exercises

- Find every field from `bootstrap` that the shell actually uses.
- Identify one way this component is coupled to backend module metadata.
- Propose a smaller prop shape that would make the shell less dependent on the full bootstrap payload.
- Explain why `children` is the right abstraction here.

## Observed Facts vs Inference

Observed from code:

- This component renders workspace branding, nav links, module descriptions, user info, and page children.
- It uses an `active` prop rather than reading router state directly.

Inference / likely intent:

- The author values predictable, explicit page composition over more magical layout behavior.
