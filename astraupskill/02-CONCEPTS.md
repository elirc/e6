# 02 — membership is a data boundary

A workspace identifier is not an authorization credential. Every read or write should establish that the current user has a member row for that workspace — in this store through `requireMember` (`apps/api/src/data/store.ts:54-61`) or `getCurrentMemberId` (`:88-96`). Six read methods and `updateActionItem` still do not; see the guard matrix in [01](01-CODEBASE-MAP.md#per-endpoint-guard-matrix). A relation identifier adds a second check: a project must belong to the workspace; an issue type must belong to both workspace and project; a status must belong to the type; labels and assignees must belong to the workspace. Checking only that an ID exists permits cross-workspace references.

## Roles and projections

Settings have a role policy (`store.ts:137`). The policy in this project permits workspace owners and maintainers and rejects ordinary members and guests. Project creation uses the same list (`:314`); no other method checks a role. This is a concrete policy for the demo store, not a claim that every endpoint has a complete role matrix. Inbox bootstrap is a projection: notifications and preferences are filtered by the current member, while the summary uses the same member id. Updating a notification must include that recipient predicate, otherwise one member could mark another member’s row.

Mutation order matters. Validate all references before pushing an issue or creating its planner side effect (`createIssue`, `store.ts:335-343` validate; `:363-364` mutate). For updateIssue, validate candidate status and assignee before `Object.assign` (`:378-380`); preserving omitted fields means passing `{title:'new'}` does not erase status. Socket presence has an owner key independent of caller-provided memberId, so a client cannot impersonate another member or delete another socket’s cursor.

## Omission, rejection, and identity

Omission means a caller did not ask to change a field. It is different from sending an empty string or null. The current tracker update schema accepts optional strings (`apps/api/src/routes/tracker.ts:46-51`); explicit null clearing is a future contract change, not a feature of this repair. One consequence: there is no way to *unassign* an issue through the API. A title-only request therefore preserves the status. A supplied status is checked against the issue's existing `issueTypeId`, not merely the workspace: two types in the same workspace can have different workflows.

Validation ordering provides a narrow atomicity property. A bad relation cannot cause this synchronous method to modify the title and then fail. It does not establish a database transaction, rollback after arbitrary failures, or durable writes. The planner helper runs after issue mutation, and the store retains mutable object references. A persistence implementation would need to define how both records commit together.

A socket identity and member identity also serve different purposes. The demo store supplies the member acting in the workspace; the transport supplies `socket.id`, which owns that connection's presence. Two tabs for the same member have different socket IDs. Disconnecting one must preserve the other tab's entry. A client-provided `memberId` is ignored because accepting it would let the client choose who appears in the room.

## A projection change is an API contract change

Scoping `getWorkspaceBootstrap().inbox.notifications` to the current member
(`store.ts:154`) is not only a security fix - it changes what the web app receives. That deserves a
check, not an assumption, so here is the actual consumer:

- `apps/web/src/app/workspace/[workspaceId]/inbox/page.tsx:20` renders
  `bootstrap.inbox.notifications.map(...)` - the list. Correct after the change:
  a member should only see their own notifications.
- The same page's `StatCard`s read `bootstrap.inbox.summary.unread` /
  `.archived` / `.directMessages`.
- `apps/web/src/components/workspace-shell.tsx:43` renders
  `inbox.summary.unread` as the sidebar badge.

So the summary and the list are rendered side by side, and they must be
computed with the *same* scope. They were not. In the original (`snapshots/apps__api__src__data__store.ts.txt:22-26`, `:125`) `deriveInboxSummary` filtered by
`memberId` only, while the list filtered by `workspaceId` **and** `memberId`:

~~~ts
// before - member-scoped, but not workspace-scoped
const deriveInboxSummary = (notifications: Notification[], memberId: string): InboxSummary => ({
  unread: notifications.filter((item) => item.memberId === memberId && item.state === "unread").length,
  ...
});
summary: deriveInboxSummary(this.state.notifications, currentMemberId),
notifications: this.state.notifications.filter((item) => item.workspaceId === workspaceId && item.memberId === currentMemberId),
~~~

The seed has exactly one workspace, so nothing looked wrong. Add a second
workspace and the sidebar badge starts counting notifications from a workspace
the user is not currently looking at, while the list below it stays empty. The
repair (`store.ts:26-39`) makes both use one filtered array:

~~~ts
const deriveInboxSummary = (
  notifications: Notification[],
  workspaceId: string,
  memberId: string
): InboxSummary => {
  const mine = notifications.filter(
    (item) => item.workspaceId === workspaceId && item.memberId === memberId
  );
  return {
    unread: mine.filter((item) => item.state === "unread").length,
    archived: mine.filter((item) => item.state === "archived").length,
    directMessages: mine.filter((item) => item.category === "direct_messages").length
  };
};
~~~

and the test `"inbox summary counts are scoped to this workspace, not just this
member"` pins it by pushing a notification for the same member into a second
workspace and asserting the count does not move - plus the stronger assertion
that the summary equals the length of the list it summarises.

The transferable rule: **a count and the list it describes must be produced by
the same filter.** If you find yourself writing the predicate twice, derive one
from the other.
