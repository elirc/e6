# Verification and remaining limits

Run these commands from the project root with Node.js and npm installed. The recorded runtime used Node 22.16.0. The API stores synthetic records in memory; the checks below do not need PostgreSQL, Redis, Slack, a payment provider or a browser. The workspace build compiles the domain, API, Next web application and worker. It does not start the worker or apply a database schema.

```powershell
npm ci
npm run build
node node_modules/tsx/dist/cli.mjs --test apps/api/tests/security.test.ts apps/api/tests/boundaries.test.ts
```

Building the domain first makes its compiled workspace entry point available to the API and tests. For a focused API repeat after that initial build, use `npm run build --workspace @workspace/api`. Tests are invoked explicitly because the original root package has no test script. They use Node's test runner through the installed `tsx` loader, not Vitest or a browser runner.

The final [test record](evidence/root-test-05.json) and the [results summary](evidence/results.json) show **eight tests passed** at that point (a ninth was added on 2026-09-17, below). Four tests cover settings denial, create-reference rejection, recipient-scoped notification updates and per-socket registry cleanup. Three cover isolated-store positive CRUD and inbox projection, rejected updates with unchanged state, and actual socket registration with a fake transport. The eighth injects real requests into Fastify, checks successful bootstrap and 403/404 error responses, and closes the app in a `finally` block. It does not bind a network port.

The [full workspace build](evidence/root-build-01.json) passed before the final API-only review fixes. The [final API build](evidence/root-api-build-03.json) compiled those fixes, including typed store errors, issue-type status validation and the callable socket registration seam. The frontend, worker and domain source did not change after their successful build. The [results summary](evidence/results.json) records this distinction rather than implying the earlier full build included later API edits.

Expected access and missing-record failures in the repaired store paths carry `statusCode` through `StoreError`, which Fastify maps to useful client responses. Existing endpoints outside those paths retain their prior policies — including six store reads with no membership check (see [06](06-SOLUTIONS-AND-REVIEW.md)). The demo still uses a fixed current user and simulated authentication; no test establishes a real user session or tenant isolation across authenticated accounts. In-memory records remain mutable references and disappear on restart. The planner side effect is not a durable transaction. Presence is local to one server instance, and fake socket tests do not establish Redis adapter, reconnection or packet-order behavior. Explicit null clearing, durable idempotency and a complete per-endpoint permission matrix remain follow-up exercises.

## Re-verified by the review-fix pass (2026-09-17, Node 22.16.0)

The root `package.json` now has a `test` script, so the long literal command is
no longer the only way in:

```json
"test": "tsx --test apps/api/tests/security.test.ts apps/api/tests/boundaries.test.ts",
"pretest": "npm run build --workspace @workspace/domain"
```

```bash
# macOS / Linux / Windows - same command
npm test
```

Observed: `# tests 9 / # pass 9 / # fail 0`, exit 0, `duration_ms` about
190000. The count moved from 8 to 9 because this pass added
`"inbox summary counts are scoped to this workspace, not just this member"` to
`apps/api/tests/security.test.ts` alongside a real fix in
`deriveInboxSummary`, which previously scoped the inbox counts by member but
not by workspace while the list it summarised was scoped by both.

The run prints Fastify's JSON error logs for the deliberately failing 403 and
404 injections. Those lines are expected output from the passing test, not
failures - read the `# fail 0` line, not the stack traces.

`npm run build` and `npm run typecheck` were not re-run in this pass; the
delivered records still describe them, and the changes since then are confined
to `apps/api/src/data/store.ts`, `apps/api/tests/security.test.ts` and
`package.json` scripts.

## Status note (2026-10-06)

- The evidence JSON records each name a `.log` file, but no `.log` files were committed to this repository; only the JSON records under `evidence/` exist. Links above now point at those records. Their `cwd` fields are the machine paths where the commands originally ran.
- `results.json` still says 8 tests; it predates the ninth test added on 2026-09-17. It is left as recorded.
- Re-checked on a fresh clone with **no** `node_modules`, Node 22.16: the five tests in `apps/api/tests/security.test.ts` pass with the no-install command in the [README](README.md#before-you-start). `boundaries.test.ts`, `npm test`, `npm run build` and `npm run typecheck` were not re-run because they need installed dependencies.
- The practice checks in [06](06-SOLUTIONS-AND-REVIEW.md) (exercises 1-7) were run the same way: 7 of 7 passed.
