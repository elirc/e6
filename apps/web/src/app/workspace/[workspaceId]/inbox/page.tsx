import { SectionCard } from "@/components/section-card";
import { StatCard } from "@/components/stat-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function InboxPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="inbox" bootstrap={bootstrap}>
      <section className="stats-grid">
        <StatCard label="Unread" value={bootstrap.inbox.summary.unread} detail="needs attention" />
        <StatCard label="Archived" value={bootstrap.inbox.summary.archived} detail="kept for reference" />
        <StatCard label="Direct messages" value={bootstrap.inbox.summary.directMessages} detail="private communication" />
      </section>

      <SectionCard title="Notification stream" eyebrow="Inbox">
        <div className="stack-list">
          {bootstrap.inbox.notifications.map((notification) => (
            <article key={notification.id} className="stack-row">
              <strong>
                [{notification.state}] {notification.title}
              </strong>
              <span>
                {notification.category} · {notification.snippet}
              </span>
            </article>
          ))}
        </div>
      </SectionCard>
    </WorkspaceShell>
  );
}
