import { SectionCard } from "@/components/section-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function DocsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="docs" bootstrap={bootstrap}>
      <section className="workspace-grid">
        <SectionCard title="Documents" eyebrow="Docs">
          <div className="stack-list">
            {bootstrap.docs.documents.map((document) => (
              <article key={document.id} className="stack-row">
                <strong>{document.title}</strong>
                <span>
                  {document.folder ?? "General"} · {document.revisionCount} revisions · {document.presenceMemberIds.length} live
                </span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Inline discussion" eyebrow="Collaborative editing">
          <div className="stack-list">
            {bootstrap.docs.comments.map((comment) => (
              <article key={comment.id} className="stack-row">
                <strong>{comment.anchorText ?? "General comment"}</strong>
                <span>{comment.body}</span>
              </article>
            ))}
          </div>
        </SectionCard>
      </section>
    </WorkspaceShell>
  );
}
