import { SectionCard } from "@/components/section-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function ContactsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="contacts" bootstrap={bootstrap}>
      <section className="workspace-grid">
        <SectionCard title="People" eyebrow="Contacts">
          <div className="stack-list">
            {bootstrap.contacts.contacts.map((contact) => (
              <article key={contact.id} className="stack-row">
                <strong>{contact.name}</strong>
                <span>
                  {contact.kind} · {contact.roleTitle ?? "No title"}
                </span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Companies" eyebrow="CRM base">
          <div className="stack-list">
            {bootstrap.contacts.companies.map((company) => (
              <article key={company.id} className="stack-row">
                <strong>{company.name}</strong>
                <span>{company.notes}</span>
              </article>
            ))}
          </div>
        </SectionCard>
      </section>
    </WorkspaceShell>
  );
}
