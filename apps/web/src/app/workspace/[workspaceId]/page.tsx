import { SectionCard } from "@/components/section-card";
import { StatCard } from "@/components/stat-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function WorkspaceOverviewPage({
  params
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="overview" bootstrap={bootstrap}>
      <section className="stats-grid">
        <StatCard label="Unread inbox" value={bootstrap.inbox.summary.unread} detail="mentions, assignments, and DMs" />
        <StatCard label="Channels" value={bootstrap.chat.channels.length} detail="public, private, direct, and activity-linked" />
        <StatCard label="Open issues" value={bootstrap.tracker.issues.length} detail="across tracker and future business modules" />
        <StatCard label="Relations" value={bootstrap.relations.length} detail="cross-object graph edges" />
      </section>

      <section className="workspace-grid">
        <SectionCard title="Execution pulse" eyebrow="Overview">
          <div className="stack-list">
            {bootstrap.activities.map((activity) => (
              <article key={activity.id} className="stack-row">
                <strong>{activity.summary}</strong>
                <span>{activity.object.title}</span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Object graph" eyebrow="Connected work">
          <div className="stack-list">
            {bootstrap.relations.map((relation) => (
              <article key={relation.id} className="stack-row">
                <strong>{relation.from.title}</strong>
                <span>
                  {relation.type} {"->"} {relation.to.title}
                </span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Recent docs" eyebrow="Knowledge">
          <div className="stack-list">
            {bootstrap.docs.documents.map((document) => (
              <article key={document.id} className="stack-row">
                <strong>{document.title}</strong>
                <span>
                  {document.revisionCount} revisions, {document.inlineCommentCount} inline comments
                </span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Planner focus" eyebrow="Personal work">
          <div className="stack-list">
            {bootstrap.planner.actionItems.map((actionItem) => (
              <article key={actionItem.id} className="stack-row">
                <strong>{actionItem.title}</strong>
                <span>{actionItem.status}</span>
              </article>
            ))}
          </div>
        </SectionCard>
      </section>
    </WorkspaceShell>
  );
}
