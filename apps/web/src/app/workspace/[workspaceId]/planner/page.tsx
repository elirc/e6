import { SectionCard } from "@/components/section-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function PlannerPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="planner" bootstrap={bootstrap}>
      <SectionCard title="Action items" eyebrow="Planner">
        <div className="stack-list">
          {bootstrap.planner.actionItems.map((actionItem) => (
            <article key={actionItem.id} className="stack-row">
              <strong>{actionItem.title}</strong>
              <span>
                {actionItem.status}
                {actionItem.scheduledFor ? ` · ${new Date(actionItem.scheduledFor).toLocaleDateString()}` : ""}
              </span>
            </article>
          ))}
        </div>
      </SectionCard>
    </WorkspaceShell>
  );
}
