# 07 — trace HTTP and socket to state

Trace `PATCH /api/workspaces/ws_northstar/tracker/issues/issue_doc_presence` (`apps/api/src/routes/tracker.ts:44-53`) through Fastify route registration. The handler parses a Zod body, obtains the workspace id, and calls the store. `requireMember` or `getCurrentMemberId` checks the current user’s member row. A tracker create (`store.ts:330-366`) instead resolves project, type, status, assignee, and labels. On success the issue is pushed and a planner item may be created. On failure no array mutation occurs. Because the state is in memory, the operation is immediate and lost on process restart.

Trace `workspace:join`: Socket.IO invokes the callback with a payload. The handler enters try before reading fields, validates workspaceId, calls `getWorkspaceBootstrap`, then joins `workspace:<id>`. An exception calls the callback with `{ok:false}`. Trace `doc:presence`: it validates object fields, gets the current member, checks the document, stores by socket id, and broadcasts the map values. The caller’s memberId is never authoritative. Disconnect removes that socket’s keys only.

Not every route reaches a guard: `GET .../docs/documents` goes straight to `listDocuments`, which never checks membership (see [06](06-SOLUTIONS-AND-REVIEW.md#1-six-reads-and-one-update-skip-the-membership-guard-high)). A production trace would add a durable transaction and real session verifier. This trace intentionally stops at the MemoryStore and mock socket boundary; it does not claim authentication, database isolation, or Redis behavior.

## The last-disconnect path, in two files

The disconnect trace above is `apps/api/src/realtime/presence-registry.ts:18` plus its caller in `apps/api/src/realtime/socket-server.ts:62`. `removeSocket` returns one change entry per key the socket held — including keys whose map is now empty, which is what makes the final empty broadcast happen.

```ts
  removeSocket(socketId: string) {
    const changes: Array<{ key: string; entries: PresenceEntry[] }> = [];
    for (const key of this.keysBySocket.get(socketId) ?? []) {
      const values = this.entries.get(key);
      values?.delete(socketId);
      const next = values ? [...values.values()] : [];
      if (!values || values.size === 0) this.entries.delete(key);
      changes.push({ key, entries: next });
    }
    this.keysBySocket.delete(socketId);
    return changes;
  }

// socket-server.ts
    socket.on("disconnect", () => {
      for (const { key, entries } of presence.removeSocket(socket.id)) {
        io.to(`workspace:${key.split(":")[0]}`).emit("doc:presence", entries);
      }
    });
```

## Trace a rejection and a last disconnect

Use a concrete title edit: `PATCH /api/workspaces/<workspaceId>/tracker/issues/<issueId>` with `{"title":"Renamed"}`. Replace the placeholders with IDs from a local seed. The route validates the body, the store establishes membership, the issue lookup establishes workspace ownership, and the update applies only supplied fields. Add a status ID from another type to the same body. Validation must now reject before the title changes. The executed update test compares the issue and planner arrays with independent originals to establish that boundary.

For the socket trace, begin with two sockets in the same workspace. Both announce the same document. The registry stores two entries, one per socket. Disconnect socket A: `removeSocket` removes its entry, returns the remaining entry, and the handler broadcasts a one-element list. Disconnect B: the registry removes its final document map and returns an empty list; the handler still broadcasts that empty list. Omitting the final broadcast would leave clients showing a participant who has gone away.

Now consider a rejected asynchronous join. `socket.join` can return a promise when adapters perform asynchronous work. The handler awaits it inside the try block so a rejection can produce an acknowledgment failure instead of an unhandled promise. The finite fake join resolves; a rejecting adapter and a multi-process adapter remain integration exercises. The implementation improves error handling without claiming a distributed-delivery guarantee.

## The six boundaries, with the real expression at each

| # | Boundary | File | Expression |
|---|---|---|---|
| 1 | Web page | `apps/web/src/app/workspace/[workspaceId]/inbox/page.tsx:20` | `bootstrap.inbox.notifications.map((notification) => ...)` |
| 2 | HTTP route | `apps/api/src/routes/workspaces.ts:24-27` | `GET /api/workspaces/:workspaceId/bootstrap` |
| 3 | Identity | `apps/api/src/data/store.ts:88` | `getCurrentMemberId(workspaceId)` - throws `StoreError(..., 403)` for a non-member |
| 4 | Projection | `apps/api/src/data/store.ts:154` | `this.state.notifications.filter((item) => item.workspaceId === workspaceId && item.memberId === currentMemberId)` |
| 5 | Derived counts | `apps/api/src/data/store.ts:26-39` | the same filter, reused - see chapter 02 |
| 6 | Error mapping | Fastify | reads `error.statusCode` off the thrown `StoreError` |

Boundary 3 is where identity stops being a string the client sent and becomes
something the server decided:

~~~ts
getCurrentMemberId(workspaceId: string): string {
  const member = this.state.members.find(
    (candidate) => candidate.workspaceId === workspaceId && candidate.userId === this.state.currentUserId
  );
  if (!member) {
    throw new StoreError("Current user is not a member of this workspace", 403);
  }
  return member.id;
}
~~~

Every guard downstream depends on this one function refusing to answer for a
non-member. The socket layer calls the same function rather than trusting a
`memberId` in the payload - that was the presence bug, and this is the line
that fixes it.
