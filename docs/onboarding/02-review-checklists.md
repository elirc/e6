# Review Checklists

These checklists are tailored to the patterns in this repo. Where a known instance exists, it is cited with file:line; the full write-up is in `astraupskill/06-SOLUTIONS-AND-REVIEW.md`.

## Business Logic / Services

What to look for:

- Whether the logic updates all related state, not just the primary entity.
- Whether read helpers and write helpers are clearly separated.
- Whether cross-workspace boundaries are preserved.

Common failure modes:

- A write updates the main object but forgets derived state.
- A helper reads or mutates objects from the wrong workspace.
- Side effects become duplicated because dedupe logic is missing.

Good questions to ask:

- What other objects depend on this mutation?
- Is there an invariant that should still hold after this method runs?
- If this logic runs twice, is the result still correct?

Subtle bugs a junior dev might miss:

- `ensureActionItemForIssue(...)` style logic creating duplicates when assignment events repeat. (The current version matches on owner + source issue, `apps/api/src/data/store.ts:393-402`.)
- A count and the list it summarises computed with different filters. The inbox summary had exactly this bug until it was rewritten to share one filter (`store.ts:26-39`).

## API Routes / Controllers

What to look for:

- Input validation at the boundary.
- Clear delegation to domain logic instead of embedding rules in the handler.
- Reasonable response shapes and status handling.

Common failure modes:

- Routes accept invalid but typed-looking data.
- Routes duplicate business logic already present elsewhere.
- Routes skip permission or membership checks.

Good questions to ask:

- Is this route validating the shape and meaning of the input?
- Is this route too smart?
- What happens if the path parameter refers to an object outside the caller's workspace?

Subtle bugs a junior dev might miss:

- Validating `statusId` as "a string" without checking that it belongs to the same workspace or issue type. (The store now checks this: `store.ts:340`, `:379`.)
- Returning a success stub that never touches state: invites (`apps/api/src/routes/workspaces.ts:35-50`), unsubscribe (`routes/inbox.ts:21-27`), and all of `routes/auth.ts`.
- `schema.parse(request.body)` throwing a `ZodError` that Fastify reports as 500, because no error handler maps it to 400.

## Database Schema And Persistence Logic

What to look for:

- Workspace scoping on tenant-owned tables.
- Unique constraints that protect business invariants.
- Whether flexible JSON fields are used intentionally and carefully.

Common failure modes:

- A new table forgets `workspaceId`.
- A uniqueness rule exists in application code but not in storage.
- JSON fields silently weaken data integrity.

Good questions to ask:

- Which invariants are enforced by the database and which are only conventions?
- If this moved from memory to PostgreSQL tomorrow, what would break?
- Is soft delete needed here or not?

Subtle bugs a junior dev might miss:

- A relation table allowing cross-workspace links because no app-level guard exists.
- A generic `Json` reference field making it easy to store malformed object references.

## Frontend State And UI Behavior

What to look for:

- Clear separation between data fetching and presentation.
- Whether page components depend on overly broad payloads.
- Whether the UI displays derived server truth or local assumptions.

Common failure modes:

- A shared bootstrap contract grows until many pages become fragile.
- UI renders stale assumptions after a backend contract change.
- Navigation or counts stop matching reality because they are derived in multiple places.

Good questions to ask:

- Is this component responsible for layout, data fetching, or both?
- Could this page survive a partial failure, or does it require the whole bootstrap payload?
- Does this UI depend on hidden coupling to server response shape?

Subtle bugs a junior dev might miss:

- A harmless-looking rename in `WorkspaceBootstrap` breaking multiple screens at once.
- A navigation badge using data that is only valid for one current user.

## Async Code / Concurrency / Race Conditions

What to look for:

- Dedupe keys for client retries or reconnects.
- Idempotency for repeated events.
- Shared mutable state accessed by multiple request paths.

Common failure modes:

- Double-creating a resource on retry.
- Updating derived state in one path but not another.
- Mutating shared in-memory state without thinking about concurrent requests.

Good questions to ask:

- If the client sends this twice, what happens?
- What if a read happens between two related writes?
- Is this logic assuming single-threaded, single-process behavior forever?

Subtle bugs a junior dev might miss:

- `clientMessageId` dedupe returning a cached result before the caller is authorized (`store.ts:216-229`).
- Presence keeping a socket listed on a document it has left; `PresenceRegistry.upsert` only adds keys (`apps/api/src/realtime/presence-registry.ts:7-16`).

## Auth / Permissions / Security-Sensitive Paths

What to look for:

- Server-side enforcement, not just typed intent.
- Workspace membership checks on every tenant-scoped access path.
- Careful handling of private versus public data boundaries.

Common failure modes:

- Assuming a route is safe because the frontend never exposes it.
- Checking "workspace exists" instead of "caller belongs to workspace."
- Returning data from a bootstrap endpoint that includes more than the caller should see.

Good questions to ask:

- Where is the caller identity coming from?
- What exactly proves the caller can access this workspace or object?
- Does realtime code enforce the same checks as HTTP code?

Subtle bugs a junior dev might miss:

- Using `getWorkspaceBootstrap(...)` as a membership check (`socket-server.ts:29`) — it works, but builds the whole projection to answer a yes/no question.
- Treating guest users as normal members because role distinctions exist in types but not in enforcement. Only `store.ts:137` and `:314` pass a role list.
- A new store method that forgets the guard its neighbours have. Seven methods currently lack one (see the guard matrix in `astraupskill/01-CODEBASE-MAP.md`).

## Realtime Or Event-Driven Code

What to look for:

- Room scoping rules.
- Cleanup logic for disconnects and reconnects.
- Consistency between event handlers and normal API mutations.

Common failure modes:

- Broadcasting to the wrong room.
- Presence data lingering after clients disappear.
- Realtime code bypassing validation or domain rules.

Good questions to ask:

- Does this event reuse normal business logic?
- How do we know this broadcast only reaches the right workspace?
- What happens if the client reconnects mid-operation?

Subtle bugs a junior dev might miss:

- A disconnect handler that only deletes empty maps, not the disconnected socket's entry. (The original did this; `PresenceRegistry.removeSocket` now removes per socket and reports empty lists.)
- Keying presence by member instead of socket, which makes closing one tab erase the member's other tab.

## Error Handling And Observability

What to look for:

- Clear failure paths at boundaries.
- Useful logging around startup and unexpected exceptions.
- Enough information to debug request, job, or socket issues later.

Common failure modes:

- Throwing generic errors without context.
- Returning success from stubs that do nothing.
- Missing logs for important lifecycle failures.

Good questions to ask:

- If this fails in production, how would we know why?
- Are error messages safe and useful?
- Is there a boundary where errors should be translated instead of leaked?

Subtle bugs a junior dev might miss:

- A generic `API request failed` frontend error making every server problem look identical.
- Background worker failures only appearing in console logs without retry or metrics.

## Types, Contracts, And Validation

What to look for:

- Shared contracts staying aligned across frontend, backend, and schema.
- Runtime validation where external input enters.
- Avoiding false confidence from TypeScript-only checks.

Common failure modes:

- Changing a shared type without updating route validation.
- Accepting `string` IDs without validating ownership or semantic correctness.
- Mistaking compile-time safety for runtime safety.

Good questions to ask:

- Is this value validated at runtime, or only typed?
- If a type changed, which consumers need attention?
- Are there shapes in the schema that do not match the runtime store?

Subtle bugs a junior dev might miss:

- A new field added to `WorkspaceBootstrap` but never actually filled by the store.
- A route returning a shape that satisfies TypeScript locally but does not match real consumer expectations.

## Tests And Missing Test Coverage

What to look for:

- Coverage on side-effect-heavy logic.
- Coverage on multi-step flows rather than only trivial pure helpers.
- Tests for failure cases, not just happy paths.

Current state: 9 tests in `apps/api/tests/` cover settings role denial, create-reference rejection, recipient-scoped notification updates, inbox-count scoping, title-only updates, rejected updates leaving state unchanged, the socket handlers with a fake transport, and three `app.inject` status codes.

Common failure modes still present:

- No tests for the unguarded store reads, `clientMessageId` dedupe, malformed bodies through HTTP, or presence across two documents.
- No tests for reconnect or multi-instance behavior.

Good questions to ask:

- What is the most expensive bug this change could introduce?
- Which invariant should have a regression test?
- Is there a boundary test missing between route validation and store behavior?

Subtle bugs a junior dev might miss:

- Forgetting to test repeated issue assignment events.
- Forgetting to test that a user cannot access a workspace they do not belong to.
