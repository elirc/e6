import { SectionCard } from "@/components/section-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function TrackerPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);
  const statusNames = bootstrap.tracker.statuses.map((status) => status.name);

  return (
    <WorkspaceShell active="tracker" bootstrap={bootstrap}>
      <section className="workspace-grid">
        <SectionCard title="Issue list" eyebrow="Tracker">
          <div className="stack-list">
            {bootstrap.tracker.issues.map((issue) => (
              <article key={issue.id} className="stack-row">
                <strong>
                  {issue.identifier} · {issue.title}
                </strong>
                <span>
                  {issue.priority} priority · {issue.labelIds.length} labels
                </span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Board lanes" eyebrow="Kanban view">
          <div className="board-grid">
            {statusNames.map((statusName) => (
              <div key={statusName} className="board-column">
                <p>{statusName}</p>
                {bootstrap.tracker.issues
                  .filter((issue) => bootstrap.tracker.statuses.find((status) => status.id === issue.statusId)?.name === statusName)
                  .map((issue) => (
                    <article key={issue.id} className="board-card">
                      <strong>{issue.identifier}</strong>
                      <span>{issue.title}</span>
                    </article>
                  ))}
              </div>
            ))}
          </div>
        </SectionCard>
      </section>
    </WorkspaceShell>
  );
}
