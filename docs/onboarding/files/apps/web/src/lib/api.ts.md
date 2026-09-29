# `apps/web/src/lib/api.ts`

## What This File Is For

This file is the frontend's API access layer. It is a small adapter/helper module.

Plain-language responsibility:

- know the API base URL
- make typed fetch requests
- expose a few named read helpers for page components

## Why This File Matters

Even though it is small, this file is architecturally important because it is the main boundary between frontend rendering code and backend endpoint details.

Broader concepts it teaches:

- centralizing integration details
- typed data access from server components
- keeping pages simpler by hiding raw URL construction

## Key Exports / Main Units

- `getMe()`
  Fetches current-user/session information.
- `getWorkspaces()`
  Fetches the caller's workspaces.
- `getWorkspaceBootstrap(workspaceId)`
  Fetches the main aggregate workspace payload.
- `getPlatformStatus()`
  Fetches platform/worker/realtime status information.
- `apiGet<T>(path)`
  Shared helper for GET requests with basic error handling.

## How It Works

The file sets `apiBaseUrl` from an environment variable with a localhost fallback, then provides one generic helper:

- `apiGet<T>(path)`

That helper:

- constructs the request URL
- disables fetch caching with `cache: "no-store"`
- throws a generic error if the response is not OK
- parses JSON into the requested TypeScript shape

The exported helpers are intentionally narrow and named after product concerns rather than endpoint strings.

## How It Connects To Other Files

Inbound relationships:

- Frontend pages call these helpers directly.

Outbound relationships:

- Talks to API routes under `apps/api/src/routes/*`.
- Uses shared domain types for response typing.

Important contracts:

- Response types here must match what backend routes really return.
- If endpoint URLs or payload shapes change, this file should often be updated first.

## Important Design Choices

- One tiny fetch wrapper instead of fetch calls scattered through pages
  Improves consistency and reduces duplication.
- Named helper functions instead of generic endpoint strings in page code
  Improves readability for junior developers.
- `no-store` fetches
  Makes server-rendered pages reflect current API state instead of cached assumptions.

## Things A Junior Dev Should Notice

- TypeScript typing here does not validate the server response at runtime.
- Error handling is intentionally simple. All non-OK responses become generic failures.
- Only GET helpers exist right now. Write helpers would need similar care around errors and contracts.
- The base URL includes `/api`, so exported paths are relative to that prefix.

## Code Review Lens

- Is this helper hiding too little or too much?
- Are new frontend callers duplicating endpoint construction that belongs here?
- Are response types honest relative to backend reality?
- Does the error handling give enough context for debugging?

## Common Change Scenarios

- Adding a new page-level read
  Also inspect the matching backend route and shared response type.
- Improving error handling
  Also inspect how page components display or recover from failures.
- Adding write helpers
  Also inspect validation expectations and any optimistic UI behavior.

## Suggested Exercises

- Trace `getWorkspaceBootstrap(...)` from this file to the backend route and store.
- Identify one weakness of relying on TypeScript typing without runtime response validation.
- Propose how you would extend this file for POST/PATCH helpers without making it noisy.
- Find one page that would break if the bootstrap response changed shape.

## Observed Facts vs Inference

Observed from code:

- This file exports four named GET helpers and one generic internal helper.
- It disables fetch caching and throws a generic error on non-OK responses.

Inference / likely intent:

- The author wants a lightweight integration layer now and would probably expand it only when the number of endpoints grows.
